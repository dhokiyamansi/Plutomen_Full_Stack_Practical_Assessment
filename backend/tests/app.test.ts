import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'

const app = createApp()

describe('error responses', () => {
  it('returns 404 for an unknown route', async () => {
    const res = await request(app).get('/api/nope')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({
      success: false,
      message: 'No route for GET /api/nope',
      errors: [],
    })
  })

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/nope')
      .set('Content-Type', 'application/json')
      .send('{"broken"')
    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
  })
})
