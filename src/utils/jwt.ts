import { SignJWT } from 'jose'

export async function generateAccessToken(
  userId: number,
  secret: string
) {
  const key = new TextEncoder().encode(secret)

  return await new SignJWT({
    user_id: userId,
  })
    .setProtectedHeader({
      alg: 'HS256',
    })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key)
}