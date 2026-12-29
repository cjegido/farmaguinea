// Referencias aproximadas, no límites administrativos ni coordenadas de locales.
(function () {
  const areas = [
    {"ciudad": "Bata", "barrio": "Alep", "lat": 1.862662, "lng": 9.761547},
    {"ciudad": "Bata", "barrio": "Andjeing", "lat": 1.85, "lng": 9.75},
    {"ciudad": "Bata", "barrio": "Asonga", "lat": 1.895388, "lng": 9.792297},
    {"ciudad": "Bata", "barrio": "Bikuy", "lat": 1.861438, "lng": 9.760797},
    {"ciudad": "Bata", "barrio": "Biyendem", "lat": 1.840688, "lng": 9.802563},
    {"ciudad": "Bata", "barrio": "Bomudi", "lat": 1.878537, "lng": 9.793609},
    {"ciudad": "Bata", "barrio": "Bovano", "lat": 1.878963, "lng": 9.784922},
    {"ciudad": "Bata", "barrio": "Comandachina", "lat": 1.85332, "lng": 9.77902},
    {"ciudad": "Bata", "barrio": "Ekuku", "lat": 1.833, "lng": 9.75},
    {"ciudad": "Bata", "barrio": "Etofili", "lat": 1.859613, "lng": 9.758547},
    {"ciudad": "Bata", "barrio": "Iyubu", "lat": 1.87583, "lng": 9.78083},
    {"ciudad": "Bata", "barrio": "Lea", "lat": 1.868238, "lng": 9.785891},
    {"ciudad": "Bata", "barrio": "Mbangang", "lat": 1.863688, "lng": 9.771437},
    {"ciudad": "Bata", "barrio": "Mbogo Sogo", "lat": 1.866613, "lng": 9.764828},
    {"ciudad": "Bata", "barrio": "Moganda", "lat": 1.868163, "lng": 9.779797},
    {"ciudad": "Bata", "barrio": "Mondoasi", "lat": 1.869013, "lng": 9.775422},
    {"ciudad": "Bata", "barrio": "Mondong", "lat": 1.830188, "lng": 9.779578},
    {"ciudad": "Bata", "barrio": "Ngolo", "lat": 1.863037, "lng": 9.787359},
    {"ciudad": "Bata", "barrio": "Nkolombong", "lat": 1.853838, "lng": 9.777984},
    {"ciudad": "Bata", "barrio": "Nkuantoma", "lat": 1.819238, "lng": 9.787297},
    {"ciudad": "Bata", "barrio": "Piloto", "lat": 1.861112, "lng": 9.769328},
    {"ciudad": "Bata", "barrio": "Ukomba", "lat": 1.850263, "lng": 9.748953},
    {"ciudad": "Bata", "barrio": "Utonde", "lat": 1.941688, "lng": 9.811891},
    {"ciudad": "Bata", "barrio": "Zona Sanitaria", "lat": 1.857363, "lng": 9.769828}
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = areas;
  else {
    window.FarmaAreas = areas;
    window.FarmaNearbyArea = function (city, accuracy, distanceTo) {
      let nearest = null, best = Infinity, second = Infinity;
      for (const area of areas) {
        if (city && city !== area.ciudad) continue;
        const km = distanceTo(area);
        if (!Number.isFinite(km)) continue;
        if (km < best) { second = best; best = km; nearest = area; }
        else second = Math.min(second, km);
      }
      const margin = Number.isFinite(accuracy) && accuracy > 0 ? accuracy / 1000 : 0.1;
      return best + margin <= 1 && second - best > 2 * margin ? nearest : null;
    };
  }
})();
