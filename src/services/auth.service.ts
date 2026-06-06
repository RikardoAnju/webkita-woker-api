import bcrypt from 'bcryptjs'
import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  LoginEmailRequest,
  LoginUsernameRequest,
  RegisterRequest,
  User,
  UserResponse,
} from '../types/user'
import { generateAccessToken } from '../utils/jwt'

function toUserResponse(user: User): UserResponse & { is_email_verified: boolean } {
  const {
    password,
    verification_token,
    token_expires_at,
    deleted_at,
    ...safeUser
  } = user

  return {
    ...safeUser,
    is_email_verified: user.email_verified_at !== null,
  }
}

function appError(message: string, code = 400, field = '') {
  return {
    status: 'error',
    message,
    code,
    field,
  }
}

function generateSecureToken(length = 32) {
  const bytes = crypto.getRandomValues(new Uint8Array(length))

  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function loginWithEmail(
  supabase: SupabaseClient,
  req: LoginEmailRequest,
  jwtSecret: string
) {
  if (!req.email || !req.password) {
    throw appError('Format data tidak valid', 400)
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', req.email)
    .is('deleted_at', null)
    .single<User>()

  if (error || !user) {
    throw appError('Email/username atau password salah', 401, 'credentials')
  }

  const validPassword = await bcrypt.compare(req.password, user.password)

  if (!validPassword) {
    throw appError('Email/username atau password salah', 401, 'credentials')
  }

  if (!user.email_verified_at) {
    throw appError('Email belum diverifikasi, silakan cek inbox Anda', 403, 'email')
  }

  if (user.is_aktif !== 'Y') {
    throw appError('Akun tidak aktif', 403, 'user')
  }

  const token = await generateAccessToken(user.id, jwtSecret)
  const responseUser = toUserResponse(user)

  return {
    user: responseUser,
    accessToken: token,
  }
}

export async function loginWithUsername(
  supabase: SupabaseClient,
  req: LoginUsernameRequest,
  jwtSecret: string
) {
  if (!req.username || !req.password) {
    throw appError('Format data tidak valid', 400)
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('username', req.username)
    .is('deleted_at', null)
    .single<User>()

  if (error || !user) {
    throw appError('Email/username atau password salah', 401, 'credentials')
  }

  const validPassword = await bcrypt.compare(req.password, user.password)

  if (!validPassword) {
    throw appError('Email/username atau password salah', 401, 'credentials')
  }

  if (!user.email_verified_at) {
    throw appError('Email belum diverifikasi, silakan cek inbox Anda', 403, 'email')
  }

  if (user.is_aktif !== 'Y') {
    throw appError('Akun tidak aktif', 403, 'user')
  }

  const token = await generateAccessToken(user.id, jwtSecret)
  const responseUser = toUserResponse(user)

  return {
    user: responseUser,
    accessToken: token,
  }
}

export async function registerUser(
  supabase: SupabaseClient,
  req: RegisterRequest
) {
  if (!req.username || !req.email || !req.password) {
    throw appError('Format data tidak valid', 400)
  }

  if (req.username.length < 3) {
    throw appError('Username minimal 3 karakter', 400, 'username')
  }

  if (req.password.length < 8) {
    throw appError('Password minimal 8 karakter', 400, 'password')
  }

  const { count: emailCount, error: emailError } = await supabase
    .from('users')
    .select('id', { count: 'exact', head: true })
    .eq('email', req.email)

  if (emailError) {
    throw appError(emailError.message, 500)
  }

  if ((emailCount || 0) > 0) {
    throw appError('Email sudah terdaftar', 409, 'email')
  }

  const { count: usernameCount, error: usernameError } = await supabase
    .from('users')
    .select('id', { count: 'exact', head: true })
    .eq('username', req.username)

  if (usernameError) {
    throw appError(usernameError.message, 500)
  }

  if ((usernameCount || 0) > 0) {
    throw appError('Username sudah digunakan', 409, 'username')
  }

  const hashedPassword = await bcrypt.hash(req.password, 12)
  const verificationToken = generateSecureToken(32)

  const tokenExpiresAt = new Date()
  tokenExpiresAt.setHours(tokenExpiresAt.getHours() + 24)

  const { data: user, error } = await supabase
    .from('users')
    .insert({
      username: req.username,
      first_name: req.first_name || '',
      last_name: req.last_name || '',
      email: req.email,
      phone: req.phone || '',
      password: hashedPassword,
      group_id: req.group_id || 2,
      role: 'user',
      is_aktif: 'N',
      subscribe_newsletter: req.subscribe_newsletter || false,
      verification_token: verificationToken,
      token_expires_at: tokenExpiresAt.toISOString(),
    })
    .select('*')
    .single<User>()

  if (error || !user) {
    throw appError(error?.message || 'Gagal simpan user', 500)
  }

  return toUserResponse(user)
}