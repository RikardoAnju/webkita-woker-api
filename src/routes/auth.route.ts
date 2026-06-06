import { Hono } from 'hono'
import { createSupabase } from '../lib/supabase'
import {
    loginWithEmail,
    loginWithUsername,
    registerUser,
} from '../services/auth.service'

type Env = {
    SUPABASE_URL: string
    SUPABASE_SERVICE_ROLE_KEY: string
    JWT_SECRET: string
}

export const authRoute = new Hono<{ Bindings: Env }>()

authRoute.get('/test', async (c) => {
    return c.json({
        message: 'Auth route works',
    })
})

authRoute.post('/login-email', async (c) => {
    try {
        const body = await c.req.json()

        const supabase = createSupabase(
            c.env.SUPABASE_URL,
            c.env.SUPABASE_SERVICE_ROLE_KEY
        )

        const result = await loginWithEmail(supabase, body, c.env.JWT_SECRET)

        return c.json({
            status: 'success',
            message: 'Login berhasil',
            user: result.user,
            accessToken: result.accessToken,
        })
    } catch (err: any) {
        return c.json(
            {
                status: 'error',
                field: err.field,
                message: err.message,
            },
            err.code || 500
        )
    }
})

authRoute.post('/login-username', async (c) => {
    try {
        const body = await c.req.json()

        const supabase = createSupabase(
            c.env.SUPABASE_URL,
            c.env.SUPABASE_SERVICE_ROLE_KEY
        )

        const result = await loginWithUsername(supabase, body, c.env.JWT_SECRET)

        return c.json({
            status: 'success',
            message: 'Login berhasil',
            user: result.user,
            accessToken: result.accessToken,
        })
    } catch (err: any) {
        return c.json(
            {
                status: 'error',
                field: err.field,
                message: err.message,
            },
            err.code || 500
        )
    }
})

authRoute.post('/register', async (c) => {
    try {
        const body = await c.req.json()

        const supabase = createSupabase(
            c.env.SUPABASE_URL,
            c.env.SUPABASE_SERVICE_ROLE_KEY
        )

        const user = await registerUser(supabase, body)

        return c.json(
            {
                status: 'success',
                message:
                    'Registrasi berhasil! Silakan cek email Anda untuk verifikasi akun.',
                data: user,
            },
            201
        )
    } catch (err: any) {
        return c.json(
            {
                status: 'error',
                field: err.field,
                message: err.message,
            },
            err.code || 500
        )
    }
})

authRoute.get('/verify-email', async (c) => {
    return c.json({
        message: 'Verify Email',
    })
})

authRoute.post('/forgot-password', async (c) => {
    return c.json({
        message: 'Forgot Password',
    })
})

authRoute.post('/reset-password', async (c) => {
    return c.json({
        message: 'Reset Password',
    })
})

authRoute.post('/resend-verification', async (c) => {
    return c.json({
        message: 'Resend Verification',
    })
})

authRoute.get('/profile', async (c) => {
    return c.json({
        message: 'Profile',
    })
})