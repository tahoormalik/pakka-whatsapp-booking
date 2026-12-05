-- Customer's own time zone (academy students abroad). NULL = same as the business.
ALTER TABLE appointments ADD COLUMN customer_timezone TEXT;

-- Webhook delivery statuses look messages up by WhatsApp id.
CREATE INDEX idx_msg_wa_id ON message_log(wa_message_id);

-- Staff login for the demo business (test credentials, demo data only):
--   email: owner@demo.test   password: demo1234
INSERT INTO staff_users (clinic_id, email, password_hash, role)
VALUES (1, 'owner@demo.test', 'pbkdf2$50000$gfqQ0+8YgcEB9jjsl31JZQ==$21EIomwAj3d59SlUvyu3cnMbFOZNPt4fN86SReDXZ9M=', 'owner');
