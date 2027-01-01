import bcrypt from 'bcryptjs'

export const hashPassword = (password: string) => bcrypt.hash(password, 10)

// Compared against when the email is unknown, so both failures take equally long.
const unknownUserHash = hashPassword('no user has this password')

export async function passwordMatches(password: string, hash: string | undefined) {
  const matches = await bcrypt.compare(password, hash ?? (await unknownUserHash))
  return hash !== undefined && matches
}
