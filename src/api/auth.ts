import { http } from '@/utils/request'

export interface CaptchaResult {
  captchaID: string
  /** Base64 图片 */
  captchaImg: string
}

export interface LoginParams {
  phone: string
  password: string
  captchaID: string
  captchaCode: string
}

export interface LoginResult {
  accessToken: string
  userID: number
  username: string
  role: string
}

export interface RefreshTokenResult {
  accessToken: string
}

export interface ResetTokenResult {
  resetToken: string
}

export interface WSTicketResult {
  ticket: string
}

export type SMSScene = 'register' | 'reset' | 'login'

export interface SendSMSCodeParams {
  phone: string
  scene: SMSScene
  captchaID: string
  captchaCode: string
}

export interface RegisterParams {
  username: string
  password: string
  phone: string
  smsCode: string
}

export interface ResetPasswordParams {
  resetToken: string
  newPassword: string
}

export const getCaptcha = () => http.get<CaptchaResult>('/auth/captcha')

export const login = (data: LoginParams) => http.post<LoginResult>('/auth/login', data)

export const sendSMSCode = (data: SendSMSCodeParams) => http.post<void>('/auth/sms-code', data)

/** 注册成功后直接签发登录凭证。 */
export const register = (data: RegisterParams) => http.post<LoginResult>('/auth/register', data)

export const verifyResetCode = (phone: string, smsCode: string) =>
  http.post<ResetTokenResult>('/auth/password/verify', { phone, smsCode })

export const resetPassword = (data: ResetPasswordParams) => http.post<void>('/auth/password/reset', data)

export const getWSTicket = () => http.post<WSTicketResult>('/ws/ticket')

export const logout = () => http.post<void>('/auth/logout')
