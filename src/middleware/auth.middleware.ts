import { jwtVerify } from 'jose'
import type { Context, Next } from 'hono'

type Env = {
  JWT_SECRET: string
}

type Variables = {
  user: unknown
}

export async function authMiddleware(
  c: Context<{ Bindings: Env; Variables: Variables }>,
  next: Next
) {
  const authHeader = c.req.header('Authorization')

  if (!authHeader?.startsWith('Bearer ')) {
    return c.json(
      {
        status: 'error',
        message: 'Unauthorized',
      },
      401
    )
  }

  try {
    const token = authHeader.replace('Bearer ', '')
    const secret = new TextEncoder().encode(c.env.JWT_SECRET)

    const { payload } = await jwtVerify(token, secret)

    c.set('user', payload)

    await next()
  } catch {
    return c.json(
      {
        status: 'error',
        message: 'Token tidak valid',
      },
      401
    )
  }
}