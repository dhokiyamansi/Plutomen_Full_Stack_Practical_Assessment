import jwt from 'jsonwebtoken'
import { env } from '../../config/env.js'

/** The token only says who the user is. Role and company always come from the database. */
export const createToken = (userId: string) =>
  jwt.sign({}, env.jwtSecret, { algorithm: 'HS256', subject: userId, expiresIn: '8h' })

/** Returns the user id, or null when the token is invalid or expired. */
export function readToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
    return typeof payload === 'object' ? (payload.sub ?? null) : null
  } catch {
    return null
  }
}
