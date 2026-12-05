// Business ("clinic" in the database) lookups. Tables keep the original
// clinic_* names; the UI says "business" everywhere.

export type Business = {
  id: number
  slug: string
  name: string
  phone: string | null
  address: string | null
  timezone: string
  plan: string
}

export type Service = { id: number; name: string; duration_min: number }

export async function findBusinessBySlug(db: D1Database, slug: string): Promise<Business | null> {
  return db
    .prepare('SELECT id, slug, name, phone, address, timezone, plan FROM clinics WHERE slug = ? AND active = 1')
    .bind(slug)
    .first<Business>()
}

export async function findBusinessById(db: D1Database, id: number): Promise<Business | null> {
  return db
    .prepare('SELECT id, slug, name, phone, address, timezone, plan FROM clinics WHERE id = ? AND active = 1')
    .bind(id)
    .first<Business>()
}

export async function listServices(db: D1Database, businessId: number): Promise<Service[]> {
  const { results } = await db
    .prepare('SELECT id, name, duration_min FROM services WHERE clinic_id = ? AND active = 1 ORDER BY id')
    .bind(businessId)
    .all<Service>()
  return results
}

export async function findService(db: D1Database, businessId: number, serviceId: number): Promise<Service | null> {
  return db
    .prepare('SELECT id, name, duration_min FROM services WHERE id = ? AND clinic_id = ? AND active = 1')
    .bind(serviceId, businessId)
    .first<Service>()
}
