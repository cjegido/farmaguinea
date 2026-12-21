'use strict';

const crypto = require('crypto');
const { pool, query } = require('./db');
const { normalize } = require('./search');

function normalizedName(value) {
  return normalize(value).replace(/[^a-z0-9]+/g, ' ').trim();
}

function field(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

async function submit(pharmacyId, input) {
  const proposedName = field(input.proposedName, 120);
  const activeIngredients = field(input.activeIngredients, 500);
  const normalized = normalizedName(proposedName);
  const concentration = field(input.concentration, 120) || null;
  const form = field(input.form, 120) || null;
  const presentation = field(input.presentation, 255) || null;
  const manufacturer = field(input.manufacturer, 255) || null;
  if (proposedName.length < 2 || !normalized || activeIngredients.length < 2) {
    const error = new Error('Indica el nombre comercial y los principios activos del envase.');
    error.statusCode = 400;
    throw error;
  }
  const [counts, duplicates] = await Promise.all([
    query("SELECT COUNT(*) AS total FROM medicine_alias_suggestions WHERE pharmacy_id=? AND status='pending'", [pharmacyId]),
    query("SELECT id FROM medicine_alias_suggestions WHERE normalized_name=? AND status IN ('pending','approved') LIMIT 1", [normalized]),
  ]);
  if (Number(counts[0] && counts[0].total) >= 20) {
    const error = new Error('Tu farmacia ya tiene muchas propuestas pendientes. Espera a que se revisen.');
    error.statusCode = 429;
    throw error;
  }
  if (duplicates.length) {
    const error = new Error('Ese nombre ya está en revisión o ya fue aprobado.');
    error.statusCode = 409;
    throw error;
  }
  const id = `mas_${crypto.randomBytes(12).toString('hex')}`;
  await query(
    `INSERT INTO medicine_alias_suggestions
     (id, pharmacy_id, proposed_name, normalized_name, active_ingredients, concentration, form, presentation, manufacturer)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, pharmacyId, proposedName, normalized, activeIngredients, concentration, form, presentation, manufacturer]
  );
  return id;
}

async function review(id, adminId, input, categories) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [suggestions] = await connection.query('SELECT * FROM medicine_alias_suggestions WHERE id=? FOR UPDATE', [id]);
    const suggestion = suggestions[0];
    if (!suggestion || suggestion.status !== 'pending') {
      await connection.rollback();
      const error = new Error('La propuesta ya se revisó o no existe.');
      error.statusCode = 409;
      throw error;
    }
    const decision = field(input.decision, 20);
    const reviewNote = field(input.reviewNote, 500) || null;
    if (decision === 'reject') {
      await connection.query(
        "UPDATE medicine_alias_suggestions SET status='rejected', reviewed_by=?, review_note=?, reviewed_at=NOW() WHERE id=?",
        [adminId, reviewNote, id]
      );
      await connection.commit();
      return { status: 'rejected' };
    }
    if (!['link', 'create'].includes(decision)) {
      await connection.rollback();
      const error = new Error('Decisión de revisión no válida.');
      error.statusCode = 400;
      throw error;
    }

    const normalized = suggestion.normalized_name;
    const [medications] = await connection.query('SELECT id, nombre_comercial, sinonimos FROM medications WHERE activo=1');
    const aliasCollision = medications.find((medicine) => {
      let aliases = medicine.sinonimos || [];
      if (typeof aliases === 'string') {
        try { aliases = JSON.parse(aliases || '[]'); } catch { aliases = []; }
      }
      if (!Array.isArray(aliases)) aliases = [];
      return normalizedName(medicine.nombre_comercial) === normalized || aliases.some((alias) => normalizedName(alias) === normalized);
    });
    let medicineId;
    if (decision === 'link') {
      medicineId = field(input.medicineId, 32);
      const target = medications.find((medicine) => medicine.id === medicineId);
      if (!target) {
        await connection.rollback();
        const error = new Error('Selecciona una ficha activa para vincular el nombre.');
        error.statusCode = 400;
        throw error;
      }
      if (aliasCollision && aliasCollision.id !== target.id) {
        await connection.rollback();
        const error = new Error('El nombre ya coincide con otra ficha. Comprueba la propuesta antes de aprobarla.');
        error.statusCode = 409;
        throw error;
      }
      let aliases = target.sinonimos || [];
      if (typeof aliases === 'string') {
        try { aliases = JSON.parse(aliases || '[]'); } catch { aliases = []; }
      }
      if (!Array.isArray(aliases)) aliases = [];
      const alreadyLinked = aliases.some((alias) => normalizedName(alias) === normalized) || normalizedName(target.nombre_comercial) === normalized;
      if (!alreadyLinked) {
        aliases.push(suggestion.proposed_name);
        await connection.query('UPDATE medications SET sinonimos=? WHERE id=?', [JSON.stringify(aliases), target.id]);
      }
      const [known] = await connection.query('SELECT id, medicine_id FROM medicine_synonyms WHERE term_normalized=? LIMIT 1 FOR UPDATE', [normalized]);
      if (known.length && known[0].medicine_id !== target.id) {
        await connection.rollback();
        const error = new Error('El nombre ya está vinculado a otra ficha.');
        error.statusCode = 409;
        throw error;
      }
      if (!known.length) {
        await connection.query(
          'INSERT INTO medicine_synonyms (id, term, term_normalized, medicine_id, confirmed_count) VALUES (?, ?, ?, ?, 1)',
          [`syn_${crypto.randomBytes(12).toString('hex')}`, suggestion.proposed_name, normalized, target.id]
        );
      }
    } else {
      const ingredients = suggestion.active_ingredients.split(/[;,\n]+/).map((item) => item.trim()).filter(Boolean);
      const category = field(input.category, 60);
      const requiresPrescription = field(input.requiresPrescription, 1);
      if (!ingredients.length || ingredients.some((item) => item.length > 255) || !categories[category] || !['0', '1'].includes(requiresPrescription)) {
        await connection.rollback();
        const error = new Error('Completa los principios activos, la categoría y la condición de receta.');
        error.statusCode = 400;
        throw error;
      }
      if (aliasCollision) {
        await connection.rollback();
        const error = new Error('Ese nombre ya existe en otra ficha. Vincula la propuesta con la ficha existente.');
        error.statusCode = 409;
        throw error;
      }
      medicineId = crypto.randomBytes(12).toString('hex');
      await connection.query(
        `INSERT INTO medications
         (id, nombre_comercial, principio_activo, concentracion, forma, presentacion, laboratorio, categoria,
          requiere_receta, sinonimos, nota_ficha, activo, created_date, updated_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
        [medicineId, suggestion.proposed_name, JSON.stringify(ingredients), suggestion.concentration,
          suggestion.form, suggestion.presentation, suggestion.manufacturer, category, Number(requiresPrescription),
          JSON.stringify([]), 'Ficha revisada y aprobada por administración a partir de una propuesta de farmacia.']
      );
    }
    await connection.query(
      "UPDATE medicine_alias_suggestions SET status='approved', approved_medicine_id=?, reviewed_by=?, review_note=?, reviewed_at=NOW() WHERE id=?",
      [medicineId, adminId, reviewNote, id]
    );
    await connection.commit();
    return { status: 'approved', medicineId };
  } catch (error) {
    try { await connection.rollback(); } catch {}
    throw error;
  } finally { connection.release(); }
}

async function list(status) {
  return query(
    `SELECT s.*, p.name AS pharmacy_name, p.city AS pharmacy_city,
            m.nombre_comercial AS approved_medicine_name
     FROM medicine_alias_suggestions s
     JOIN pharmacies p ON p.id=s.pharmacy_id
     LEFT JOIN medications m ON m.id=s.approved_medicine_id
     WHERE s.status=? ORDER BY s.created_at DESC LIMIT 300`, [status]
  );
}

module.exports = { submit, review, list };
