START TRANSACTION;

DELETE FROM pharmacy_stock
WHERE farmacia_id IN (SELECT id FROM pharmacies WHERE name = 'Farmacia Los Ángeles' AND city = 'Bata');

DELETE FROM pharmacy_services
WHERE farmacia_id IN (SELECT id FROM pharmacies WHERE name = 'Farmacia Los Ángeles' AND city = 'Bata');

DELETE FROM pharmacy_push_subscriptions
WHERE pharmacy_id IN (SELECT id FROM pharmacies WHERE name = 'Farmacia Los Ángeles' AND city = 'Bata');

DELETE FROM pharmacies WHERE name = 'Farmacia Los Ángeles' AND city = 'Bata';

COMMIT;
