# Exportação semântica — autenticação

Este documento reúne o código-fonte do fluxo de autenticação do portal **Descubra Nossa Cidade**.
A organização segue a semântica do Next.js App Router:

- **HEAD:** metadados e códigos globais inseridos pelo layout raiz;
- **BODY:** componentes compartilhados e cada tela/rota;
- **FOOTER:** rodapé público e encerramento semântico das telas de autenticação;
- **AÇÕES DE SERVIDOR:** cadastro, login, recuperação, redefinição e logout;
- **BACKEND:** sessão HTTP-only, política de senha e coleção de usuários do Payload CMS;
- **ESTILOS:** folha global que contém a identidade visual e os estilos das telas.

> No App Router, as páginas não repetem as tags `<html>`, `<head>` e `<body>`.
> Essas tags pertencem ao layout raiz. Cada `page.tsx` fornece o conteúdo da rota.
> O logout também não é uma página: ele é executado por uma Server Action e redireciona
> o usuário com segurança.

## HEAD e BODY globais

**Arquivo original:** `src/app/(frontend)/layout.tsx`

```tsx
import React from 'react'
import type { Metadata } from 'next'
import Script from 'next/script'
import { BodyCustomCode, renderHeadCustomCode } from '@/lib/make-custom-code'
import { makeSiteSettings, sanitizeHtmlAttribute } from '@/lib/make-site-settings'
import './styles.css'

const defaultTitle = 'Descubra Nossa Cidade'
const title = makeSiteSettings.title ?? defaultTitle
const description =
  makeSiteSettings.description ??
  'Portal de turismo, cultura, eventos e experiências da nossa cidade'
const favicon = makeSiteSettings.icons?.icon
const socialImage = makeSiteSettings.openGraph?.image
const googleAnalyticsId = sanitizeHtmlAttribute(makeSiteSettings.analytics?.googleAnalyticsId)

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title,
  description,
  robots: makeSiteSettings.robots?.index === false ? { follow: false, index: false } : undefined,
  icons: favicon ? { icon: favicon } : undefined,
  openGraph: {
    title,
    description,
    images: socialImage ? [socialImage] : undefined,
  },
  twitter: socialImage
    ? {
        card: 'summary_large_image',
        images: [socialImage],
      }
    : undefined,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const language = sanitizeHtmlAttribute(makeSiteSettings.language) || 'pt-BR'
  const addBypassLinks = makeSiteSettings.accessibility?.addBypassLinks === true
  const customScripts = makeSiteSettings.customScripts

  return (
    <html data-scroll-behavior="smooth" lang={language}>
      <head>
        {renderHeadCustomCode(customScripts?.headStart, 'head-start')}
        {renderHeadCustomCode(customScripts?.headEnd, 'head-end')}
      </head>
      <body className="min-h-screen bg-cream text-ink antialiased">
        <BodyCustomCode html={customScripts?.bodyStart} />
        {addBypassLinks && (
          <a className="figma-bypass-link" href="#root">
            Skip to content
          </a>
        )}
        <div id="root" tabIndex={-1}>
          {children}
        </div>
        {googleAnalyticsId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Script id="figma-google-analytics" strategy="afterInteractive">
              {`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(googleAnalyticsId)});
`}
            </Script>
          </>
        )}
        <BodyCustomCode html={customScripts?.bodyEnd} />
      </body>
    </html>
  )
}

```

## BODY compartilhado — estrutura das telas de autenticação

**Arquivo original:** `src/app/(frontend)/auth/auth-shell.tsx`

```tsx
import Link from 'next/link'

type Props = {
  children: React.ReactNode
  eyebrow: string
  intro: string
  title: React.ReactNode
}

export function AuthShell({ children, eyebrow, intro, title }: Props) {
  return (
    <main className="auth-page">
      <section className="auth-visual" aria-label="Boas-vindas ao portal">
        <div className="auth-visual-shade" />
        <Link className="auth-brand brand brand-light" href="/">
          <span className="brand-mark auth-pin" aria-hidden="true">
            ●
          </span>
          <span>
            <strong>DESCUBRA</strong>
            <small>NOSSA CIDADE</small>
          </span>
        </Link>
        <div className="auth-visual-copy">
          <p className="eyebrow light">
            <span /> SUA CIDADE, DO SEU JEITO
          </p>
          <h2>
            Guarde lugares.
            <br />
            <em>Crie memórias.</em>
          </h2>
          <p>Entre para salvar seus roteiros e continuar descobrindo de onde parou.</p>
        </div>
        <p className="auth-photo-credit">Centro Histórico • Nossa Cidade</p>
      </section>

      <section className="auth-panel">
        <Link className="back-home" href="/">
          ← Voltar para o portal
        </Link>
        <div className="auth-card">
          <p className="eyebrow">
            <span /> {eyebrow}
          </p>
          <h1>{title}</h1>
          <p className="auth-intro">{intro}</p>
          {children}
        </div>
        <p className="auth-security">Ambiente seguro • Seus dados são protegidos</p>
      </section>
    </main>
  )
}

```

## BODY compartilhado — formulário interativo

**Arquivo original:** `src/app/(frontend)/auth/auth-form.tsx`

```tsx
'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import type { AuthActionState } from './actions'

type Field = {
  autoComplete: string
  label: string
  name: string
  passwordPolicy?: boolean
  placeholder: string
  type: 'email' | 'password' | 'text'
}

type Props = {
  action: (state: AuthActionState, formData: FormData) => Promise<AuthActionState>
  fields: Field[]
  footer: React.ReactNode
  hiddenToken?: string
  submitLabel: string
  terms?: boolean
}

const initialState: AuthActionState = {}

export function AuthForm({ action, fields, footer, hiddenToken, submitLabel, terms }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState)
  const [visibleFields, setVisibleFields] = useState<Record<string, boolean>>({})

  return (
    <form action={formAction} className="auth-form">
      {hiddenToken && <input name="token" type="hidden" value={hiddenToken} />}
      {fields.map((field) => {
        const passwordField = field.type === 'password'
        const isVisible = visibleFields[field.name]
        return (
          <div className="auth-field" key={field.name}>
            <label htmlFor={field.name}>{field.label}</label>
            <div className="auth-input-wrap">
              <input
                autoComplete={field.autoComplete}
                id={field.name}
                minLength={field.passwordPolicy ? 8 : undefined}
                name={field.name}
                pattern={field.passwordPolicy ? '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}' : undefined}
                placeholder={field.placeholder}
                required
                title={
                  field.passwordPolicy
                    ? 'Use maiúscula, minúscula, número e 8 caracteres.'
                    : undefined
                }
                type={passwordField && isVisible ? 'text' : field.type}
              />
              {passwordField && (
                <button
                  aria-label={isVisible ? 'Ocultar senha' : 'Mostrar senha'}
                  className="password-toggle"
                  onClick={() =>
                    setVisibleFields((current) => ({ ...current, [field.name]: !isVisible }))
                  }
                  type="button"
                >
                  {isVisible ? 'Ocultar' : 'Mostrar'}
                </button>
              )}
            </div>
            {field.passwordPolicy && (
              <ul className="password-rules" aria-label="Requisitos da senha">
                <li>Mínimo de 8 caracteres</li>
                <li>Uma letra maiúscula</li>
                <li>Uma letra minúscula</li>
                <li>Um número</li>
              </ul>
            )}
          </div>
        )
      })}

      {terms && (
        <label className="terms-check">
          <input name="terms" type="checkbox" />
          <span>
            Li e aceito os <Link href="/termos">termos de uso</Link> e a política de privacidade.
          </span>
        </label>
      )}

      {state.error && (
        <p className="form-message error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="form-message success" role="status">
          {state.success}
        </p>
      )}

      <button className="auth-submit" disabled={pending} type="submit">
        {pending ? 'Aguarde...' : submitLabel}
        <span aria-hidden="true">→</span>
      </button>
      {footer}
    </form>
  )
}

```

## Tela de login — `/entrar`

**Arquivo original:** `src/app/(frontend)/entrar/page.tsx`

```tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { appAuth } from '@/lib/app-auth'
import { AuthForm } from '../auth/auth-form'
import { AuthShell } from '../auth/auth-shell'
import { loginAction } from '../auth/actions'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ logout?: string }>
}) {
  if (await appAuth.currentUser()) redirect('/area-restrita')
  const { logout } = await searchParams

  return (
    <AuthShell
      eyebrow="ÁREA DO VISITANTE"
      intro="Acesse seus lugares favoritos, roteiros salvos e histórico de navegação."
      title={
        <>
          Bem-vindo
          <br />
          <em>de volta.</em>
        </>
      }
    >
      {logout === '1' && (
        <p className="form-message success">Você saiu da área restrita com segurança.</p>
      )}
      <AuthForm
        action={loginAction}
        fields={[
          {
            autoComplete: 'email',
            label: 'E-mail',
            name: 'email',
            placeholder: 'seu@email.com',
            type: 'email',
          },
          {
            autoComplete: 'current-password',
            label: 'Senha',
            name: 'password',
            placeholder: 'Digite sua senha',
            type: 'password',
          },
        ]}
        footer={
          <>
            <Link className="forgot-link" href="/esqueci-minha-senha">
              Esqueci minha senha
            </Link>
            <p className="auth-switch">
              Ainda não tem uma conta? <Link href="/cadastro">Cadastre-se</Link>
            </p>
          </>
        }
        submitLabel="Entrar"
      />
    </AuthShell>
  )
}

```

## Tela de cadastro — `/cadastro`

**Arquivo original:** `src/app/(frontend)/cadastro/page.tsx`

```tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { appAuth } from '@/lib/app-auth'
import { registerAction } from '../auth/actions'
import { AuthForm } from '../auth/auth-form'
import { AuthShell } from '../auth/auth-shell'

export default async function RegisterPage() {
  if (await appAuth.currentUser()) redirect('/area-restrita')

  return (
    <AuthShell
      eyebrow="CRIE SUA CONTA"
      intro="Cadastre-se gratuitamente e monte uma experiência feita para você."
      title={
        <>
          Comece sua
          <br />
          <em>jornada.</em>
        </>
      }
    >
      <AuthForm
        action={registerAction}
        fields={[
          {
            autoComplete: 'name',
            label: 'Nome completo',
            name: 'name',
            placeholder: 'Como podemos chamar você?',
            type: 'text',
          },
          {
            autoComplete: 'email',
            label: 'E-mail',
            name: 'email',
            placeholder: 'seu@email.com',
            type: 'email',
          },
          {
            autoComplete: 'new-password',
            label: 'Senha',
            name: 'password',
            passwordPolicy: true,
            placeholder: 'Crie uma senha segura',
            type: 'password',
          },
          {
            autoComplete: 'new-password',
            label: 'Confirme sua senha',
            name: 'confirmation',
            placeholder: 'Repita sua senha',
            type: 'password',
          },
        ]}
        footer={
          <p className="auth-switch">
            Já possui uma conta? <Link href="/entrar">Entre agora</Link>
          </p>
        }
        submitLabel="Criar minha conta"
        terms
      />
    </AuthShell>
  )
}

```

## Tela de recuperação — `/esqueci-minha-senha`

**Arquivo original:** `src/app/(frontend)/esqueci-minha-senha/page.tsx`

```tsx
import Link from 'next/link'
import { forgotPasswordAction } from '../auth/actions'
import { AuthForm } from '../auth/auth-form'
import { AuthShell } from '../auth/auth-shell'

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="RECUPERAR ACESSO"
      intro="Informe o e-mail cadastrado. Enviaremos um link seguro para você criar uma nova senha."
      title={
        <>
          Vamos recuperar
          <br />
          <em>seu acesso.</em>
        </>
      }
    >
      <AuthForm
        action={forgotPasswordAction}
        fields={[
          {
            autoComplete: 'email',
            label: 'E-mail',
            name: 'email',
            placeholder: 'seu@email.com',
            type: 'email',
          },
        ]}
        footer={
          <p className="auth-switch">
            Lembrou sua senha? <Link href="/entrar">Voltar para o login</Link>
          </p>
        }
        submitLabel="Enviar link de recuperação"
      />
    </AuthShell>
  )
}

```

## Tela de redefinição — `/redefinir-senha`

**Arquivo original:** `src/app/(frontend)/redefinir-senha/page.tsx`

```tsx
import Link from 'next/link'
import { resetPasswordAction } from '../auth/actions'
import { AuthForm } from '../auth/auth-form'
import { AuthShell } from '../auth/auth-shell'

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token = '' } = await searchParams

  return (
    <AuthShell
      eyebrow="NOVA SENHA"
      intro="Escolha uma senha forte e diferente das que você já utilizou."
      title={
        <>
          Um novo começo,
          <br />
          <em>com segurança.</em>
        </>
      }
    >
      {token ? (
        <AuthForm
          action={resetPasswordAction}
          fields={[
            {
              autoComplete: 'new-password',
              label: 'Nova senha',
              name: 'password',
              passwordPolicy: true,
              placeholder: 'Crie uma senha segura',
              type: 'password',
            },
            {
              autoComplete: 'new-password',
              label: 'Confirme a nova senha',
              name: 'confirmation',
              placeholder: 'Repita sua nova senha',
              type: 'password',
            },
          ]}
          footer={
            <p className="auth-switch">
              Depois de redefinir, <Link href="/entrar">volte para o login</Link>.
            </p>
          }
          hiddenToken={token}
          submitLabel="Redefinir senha"
        />
      ) : (
        <div className="invalid-reset">
          <p className="form-message error">Este link de recuperação está incompleto.</p>
          <Link className="auth-submit" href="/esqueci-minha-senha">
            Solicitar um novo link <span>→</span>
          </Link>
        </div>
      )}
    </AuthShell>
  )
}

```

## Tela protegida — `/area-restrita`

**Arquivo original:** `src/app/(frontend)/area-restrita/page.tsx`

```tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { appAuth } from '@/lib/app-auth'
import { logoutAction } from '../auth/actions'

export default async function RestrictedAreaPage() {
  const user = await appAuth.currentUser()
  if (!user) redirect('/entrar')

  const firstName = typeof user.name === 'string' ? user.name.split(' ')[0] : 'visitante'

  return (
    <main className="restricted-page">
      <header className="restricted-header">
        <Link className="brand" href="/">
          <span className="brand-mark auth-pin" aria-hidden="true">
            ●
          </span>
          <span>
            <strong>DESCUBRA</strong>
            <small>NOSSA CIDADE</small>
          </span>
        </Link>
        <form action={logoutAction}>
          <button className="logout-button" type="submit">
            Sair com segurança
          </button>
        </form>
      </header>

      <section className="restricted-hero">
        <p className="eyebrow light">
          <span /> ÁREA RESTRITA
        </p>
        <h1>
          Olá, {firstName}.<br />
          <em>A cidade espera por você.</em>
        </h1>
        <p>
          Este é o seu espaço para acompanhar os lugares visitados e planejar as próximas
          descobertas.
        </p>
      </section>

      <section className="restricted-content" aria-labelledby="history-title">
        <div>
          <p className="eyebrow">
            <span /> SUA CONTA
          </p>
          <h2 id="history-title">
            Histórico de
            <br />
            <em>navegação.</em>
          </h2>
        </div>
        <div className="empty-history">
          <span aria-hidden="true">◎</span>
          <h3>Seu histórico começa aqui</h3>
          <p>
            Ao explorar os lugares e eventos do portal, suas visitas recentes aparecerão neste
            espaço.
          </p>
          <Link href="/#explorar">Explorar a cidade →</Link>
        </div>
      </section>
    </main>
  )
}

```

## Ações de servidor — inclui logout

**Arquivo original:** `src/app/(frontend)/auth/actions.ts`

```tsx
'use server'

import { redirect } from 'next/navigation'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '@/lib/password-policy'

export type AuthActionState = {
  error?: string
  success?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getString(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

function friendlyAuthError(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : ''
  if (message.includes('locked'))
    return 'Acesso temporariamente bloqueado. Tente novamente mais tarde.'
  if (message.includes('email') && message.includes('unique'))
    return 'Já existe uma conta com este e-mail.'
  return 'E-mail ou senha incorretos. Verifique os dados e tente novamente.'
}

export async function loginAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = getString(formData, 'email').toLowerCase()
  const password = getString(formData, 'password')

  if (!emailPattern.test(email) || !password) {
    return { error: 'Informe um e-mail válido e sua senha.' }
  }

  try {
    await appAuth.login(email, password)
  } catch (error) {
    return { error: friendlyAuthError(error) }
  }

  redirect('/area-restrita')
}

export async function registerAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const name = getString(formData, 'name')
  const email = getString(formData, 'email').toLowerCase()
  const password = getString(formData, 'password')
  const confirmation = getString(formData, 'confirmation')
  const acceptedTerms = formData.get('terms') === 'on'

  if (name.length < 3) return { error: 'Informe seu nome completo.' }
  if (!emailPattern.test(email)) return { error: 'Informe um e-mail válido.' }
  if (!isStrongPassword(password)) return { error: PASSWORD_POLICY_MESSAGE }
  if (password !== confirmation) return { error: 'As senhas informadas não coincidem.' }
  if (!acceptedTerms) return { error: 'Aceite os termos de uso para continuar.' }

  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'users',
      data: { email, name, password },
      overrideAccess: false,
    })
    await appAuth.login(email, password)
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : ''
    return {
      error:
        message.includes('unique') || message.includes('already')
          ? 'Já existe uma conta com este e-mail.'
          : 'Não foi possível criar sua conta. Revise os dados e tente novamente.',
    }
  }

  redirect('/area-restrita')
}

export async function forgotPasswordAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = getString(formData, 'email').toLowerCase()
  if (!emailPattern.test(email)) return { error: 'Informe um e-mail válido.' }

  try {
    const payload = await getPayloadClient()
    await payload.forgotPassword({
      collection: 'users',
      data: { email },
      overrideAccess: true,
    })
  } catch {
    // A resposta permanece genérica para não revelar se a conta existe.
  }

  return {
    success: 'Se o e-mail estiver cadastrado, você receberá as instruções em alguns minutos.',
  }
}

export async function resetPasswordAction(
  _state: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const token = getString(formData, 'token')
  const password = getString(formData, 'password')
  const confirmation = getString(formData, 'confirmation')

  if (!token) return { error: 'O link de recuperação é inválido ou está incompleto.' }
  if (!isStrongPassword(password)) return { error: PASSWORD_POLICY_MESSAGE }
  if (password !== confirmation) return { error: 'As senhas informadas não coincidem.' }

  try {
    const payload = await getPayloadClient()
    await payload.resetPassword({
      collection: 'users',
      data: { password, token },
      overrideAccess: true,
    })
  } catch {
    return { error: 'Este link expirou ou já foi utilizado. Solicite uma nova recuperação.' }
  }

  return { success: 'Senha atualizada com sucesso. Agora você já pode entrar.' }
}

export async function logoutAction() {
  await appAuth.logout()
  redirect('/entrar?logout=1')
}

```

## Sessão HTTP-only

**Arquivo original:** `src/lib/app-auth.ts`

```ts
import { cookies } from 'next/headers'
import { getPayloadClient } from '@/lib/payload'

const APP_SESSION_COOKIE = 'app-session'
const APP_USER_COLLECTION = 'users' as const

const sessionCookieOptions = {
  httpOnly: true,
  path: '/',
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
}

export function createAppAuth(collection: typeof APP_USER_COLLECTION) {
  return {
    async currentUser() {
      const token = (await cookies()).get(APP_SESSION_COOKIE)?.value
      if (!token) return null

      const payload = await getPayloadClient()
      const authHeaders = new Headers({ Authorization: `JWT ${token}` })
      const { user } = await payload.auth({ headers: authHeaders })

      if (!user || user.collection !== collection) return null
      return user
    },

    async login(email: string, password: string) {
      const payload = await getPayloadClient()
      const result = await payload.login({
        collection,
        data: { email, password },
        overrideAccess: false,
      })

      if (!result.token || !result.user) {
        throw new Error('Não foi possível iniciar a sessão.')
      }

      const cookieStore = await cookies()
      cookieStore.set(APP_SESSION_COOKIE, result.token, {
        ...sessionCookieOptions,
        expires: result.exp ? new Date(result.exp * 1000) : undefined,
      })

      return result.user
    },

    async logout() {
      const cookieStore = await cookies()
      cookieStore.set(APP_SESSION_COOKIE, '', {
        ...sessionCookieOptions,
        expires: new Date(0),
        maxAge: 0,
      })
    },
  }
}

export const appAuth = createAppAuth(APP_USER_COLLECTION)

```

## Política de senha

**Arquivo original:** `src/lib/password-policy.ts`

```ts
export const PASSWORD_POLICY_MESSAGE =
  'A senha deve ter no mínimo 8 caracteres, com letra maiúscula, letra minúscula e número.'

export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

export function isStrongPassword(password: string) {
  return PASSWORD_PATTERN.test(password)
}

```

## Coleção de usuários do Payload CMS

**Arquivo original:** `src/collections/Users.ts`

```ts
import { APIError, type Access, type CollectionConfig } from 'payload'
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../lib/password-policy'

const isSelfOrAdmin: Access = ({ req }) => {
  if (req.user?.collection === 'admins') return true
  if (req.user?.collection === 'users') {
    return { id: { equals: req.user.id } }
  }
  return false
}

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    create: () => true,
    delete: isSelfOrAdmin,
    read: isSelfOrAdmin,
    update: isSelfOrAdmin,
  },
  admin: {
    hidden: true,
    useAsTitle: 'name',
  },
  auth: {
    forgotPassword: {
      expiration: 60 * 60 * 1000,
      generateEmailHTML: (args) => {
        const token = args?.token
        const siteURL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
        const resetURL = `${siteURL}/redefinir-senha?token=${encodeURIComponent(token ?? '')}`

        return `
          <div style="font-family:Arial,sans-serif;color:#173044;line-height:1.6">
            <h1 style="color:#123f68">Redefina sua senha</h1>
            <p>Recebemos uma solicitação de recuperação de acesso ao portal Descubra Nossa Cidade.</p>
            <p><a href="${resetURL}" style="display:inline-block;background:#f4bf32;color:#092c4d;padding:12px 20px;text-decoration:none;font-weight:700">Criar nova senha</a></p>
            <p>Este link expira em 1 hora. Se você não solicitou a alteração, ignore esta mensagem.</p>
          </div>
        `
      },
      generateEmailSubject: () => 'Recuperação de acesso — Descubra Nossa Cidade',
      minRequestInterval: 30_000,
    },
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 2 * 60 * 60,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (typeof data?.password === 'string' && !isStrongPassword(data.password)) {
          throw new APIError(PASSWORD_POLICY_MESSAGE, 400)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Nome',
      required: true,
    },
  ],
  versions: false,
}

```

## Registro do backend e envio de e-mail

**Arquivo original:** `src/payload.config.ts`

```ts
import path from 'path'
import { buildFigmaConfig } from '@payloadcms/figma'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { pt as adminLanguage } from '@payloadcms/translations/languages/pt'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Users } from './collections/Users'
import { resendAdapter } from '@payloadcms/email-resend'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildFigmaConfig({
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'pt',
    supportedLanguages: { pt: adminLanguage },
  },
  collections: [Admins, Users, Media, Folders, Tags],
  email: resendAdapter({
    apiKey: process.env.RESEND_API_KEY ?? '',
    defaultFromAddress: process.env.RESEND_FROM_ADDRESS ?? 'noreply@example.com',
    defaultFromName: 'Descubra Nossa Cidade',
  }),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  plugins: [mcpPlugin({})],
  figma: {},
})

```

## Página principal — inclui HEADER, BODY e FOOTER públicos

**Arquivo original:** `src/app/(frontend)/home-client.tsx`

```tsx
'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'

const images = {
  hero: 'https://images.unsplash.com/photo-1563455227142-d0f82238d6f8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwyfHxCcmF6aWwlMjBjb2xvbmlhbCUyMGNvbG9yZnVsJTIwdG91cmlzbXxlbnwxfHx8fDE3OTMyNzk2MDB8MA&ixlib=rb-4.1.0&q=85&w=1800',
  culture:
    'https://images.unsplash.com/photo-1621945956653-54642cf7b301?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw2fHxCcmF6aWwlMjBjb2xvbmlhbCUyMGNvbG9yZnVsJTIwdG91cmlzbXxlbnwxfHx8fDE3OTMyNzk2MDB8MA&ixlib=rb-4.1.0&q=80&w=1200',
  festival:
    'https://images.unsplash.com/photo-1767321157007-4734542c01ae?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxCcmF6aWwlMjBzdHJlZXQlMjBmZXN0aXZhbCUyMG5pZ2h0JTIwbXVzaWN8ZW58MXx8fHwxNzkzMjc5NjAxfDA&ixlib=rb-4.1.0&q=80&w=1200',
  architecture:
    'https://images.unsplash.com/photo-1489194889484-95eac94a140f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw0fHxCcmF6aWwlMjBjb2xvbmlhbCUyMGNvbG9yZnVsJTIwdG91cmlzbXxlbnwxfHx8fDE3OTMyNzk2MDB8MA&ixlib=rb-4.1.0&q=80&w=1200',
  street:
    'https://images.unsplash.com/photo-1708397671739-9cf9a3e210eb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw1fHxCcmF6aWwlMjBjb2xvbmlhbCUyMGNvbG9yZnVsJTIwdG91cmlzbXxlbnwxfHx8fDE3OTMyNzk2MDB8MA&ixlib=rb-4.1.0&q=80&w=1200',
}

type IconName =
  | 'arrow'
  | 'calendar'
  | 'chevron'
  | 'compass'
  | 'food'
  | 'help'
  | 'landmark'
  | 'location'
  | 'menu'
  | 'music'
  | 'park'
  | 'search'
  | 'store'
  | 'user'
  | 'x'

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    calendar: (
      <>
        <path d="M7 3v3M17 3v3M4 9h16" />
        <rect x="4" y="5" width="16" height="16" rx="2" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    compass: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
      </>
    ),
    food: (
      <>
        <path d="M7 3v8M4 3v5c0 2 1.3 3 3 3s3-1 3-3V3M7 11v10" />
        <path d="M16 3c-2 2-2 6-2 9h4V3h-2Zm2 9v9" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.7 9a2.5 2.5 0 1 1 3.2 2.4c-.9.3-.9 1.1-.9 1.6M12 17h.01" />
      </>
    ),
    landmark: (
      <>
        <path d="m3 10 9-6 9 6M5 10h14M6 10v8M10 10v8M14 10v8M18 10v8M4 21h16" />
      </>
    ),
    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    music: (
      <>
        <path d="M9 18V5l10-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="16" cy="16" r="3" />
      </>
    ),
    park: (
      <>
        <path d="m12 3-4 7h3l-5 8h12l-5-8h3l-4-7Z" />
        <path d="M12 18v3" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    store: (
      <>
        <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
        <path d="M3 10a3 3 0 0 0 5 2 3 3 0 0 0 4 0 3 3 0 0 0 4 0 3 3 0 0 0 5-2M9 20v-5h6v5" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    x: (
      <>
        <path d="m6 6 12 12M18 6 6 18" />
      </>
    ),
  }
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
        {paths[name]}
      </g>
    </svg>
  )
}

const events = [
  {
    category: 'Música',
    date: '14 JUN',
    title: 'Festival de Inverno',
    text: 'Música, sabores e encontros para celebrar a melhor estação do ano.',
    image: images.festival,
  },
  {
    category: 'Cultura',
    date: '22 JUN',
    title: 'Circuito Histórico',
    text: 'Um passeio guiado pelas histórias e encantos que formaram nossa cidade.',
    image: images.architecture,
  },
  {
    category: 'Lazer',
    date: '29 JUN',
    title: 'Domingo na Praça',
    text: 'Feira criativa, brincadeiras e atrações para aproveitar em família.',
    image: images.culture,
  },
  {
    category: 'Experiência',
    date: '06 JUL',
    title: 'Caminhos da Cidade',
    text: 'Roteiro a pé para descobrir novos olhares, sabores e personagens locais.',
    image: images.street,
  },
]

const categories = [
  { icon: 'landmark' as IconName, label: 'Cultura e história', text: 'Memórias que vivem' },
  { icon: 'park' as IconName, label: 'Natureza e lazer', text: 'Respire novos ares' },
  { icon: 'food' as IconName, label: 'Sabores locais', text: 'Prove nossa essência' },
  { icon: 'music' as IconName, label: 'Eventos e festas', text: 'Viva cada encontro' },
]

const restaurants = [
  {
    name: 'Restaurante Galeão',
    cuisine: 'Cozinha regional e frutos do mar',
    neighborhood: 'Maria Farinha',
    address: 'Av. Dr. Cláudio José Gueiros Leite',
  },
  {
    name: 'Restaurante Mandacaru',
    cuisine: 'Sabores nordestinos',
    neighborhood: 'Nossa Senhora da Conceição',
    address: 'Av. Dr. Cláudio José Gueiros Leite',
  },
  {
    name: 'Bar e Restaurante Rosa do Mar',
    cuisine: 'Cozinha litorânea',
    neighborhood: 'Janga',
    address: 'Avenida Beira Mar',
  },
  {
    name: 'Restaurante e Pizzaria KeroMais',
    cuisine: 'Pratos brasileiros e pizzas',
    neighborhood: 'Janga',
    address: 'Av. Dr. Cláudio José Gueiros Leite',
  },
]

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [restaurantQuery, setRestaurantQuery] = useState('')
  const [slide, setSlide] = useState(0)
  const carouselRef = useRef<HTMLDivElement>(null)
  const restaurantSearchRef = useRef<HTMLInputElement>(null)

  const normalizedRestaurantQuery = normalizeSearch(restaurantQuery.trim())
  const filteredRestaurants = restaurants.filter((restaurant) =>
    normalizeSearch(Object.values(restaurant).join(' ')).includes(normalizedRestaurantQuery),
  )

  const submitRestaurantSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    document.querySelector('#restaurantes')?.scrollIntoView({ behavior: 'smooth' })
  }

  const moveCarousel = (direction: number) => {
    const next = (slide + direction + events.length) % events.length
    setSlide(next)
    const card = carouselRef.current?.querySelector<HTMLElement>('[data-event-card]')
    carouselRef.current?.scrollTo({
      left: next * ((card?.offsetWidth ?? 320) + 24),
      behavior: 'smooth',
    })
  }

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [])

  return (
    <div className="min-h-screen bg-cream text-ink">
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>

      <header className="site-header">
        <div className="container nav-shell">
          <a className="brand" href="#inicio" aria-label="Descubra nossa cidade — página inicial">
            <span className="brand-mark">
              <Icon name="location" size={22} />
            </span>
            <span>
              <strong>DESCUBRA</strong>
              <small>NOSSA CIDADE</small>
            </span>
          </a>

          <nav className="desktop-nav" aria-label="Navegação principal">
            <a className="active" href="#inicio">
              Início
            </a>
            <a href="#explorar">O que fazer</a>
            <a href="#restaurantes">Restaurantes</a>
            <a href="#agenda">Agenda</a>
            <a href="#planeje">Planeje sua visita</a>
            <a href="#prefeitura">Prefeitura</a>
          </nav>

          <div className="nav-actions">
            <a className="help-link" href="#ajuda">
              <Icon name="help" size={18} /> Ajuda
            </a>
            <a className="login-button" href="/entrar">
              <Icon name="user" size={18} /> Entrar
            </a>
            <button
              className="menu-button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              <Icon name={menuOpen ? 'x' : 'menu'} size={24} />
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="mobile-nav" aria-label="Navegação móvel">
            <a href="#inicio" onClick={() => setMenuOpen(false)}>
              Início
            </a>
            <a href="#explorar" onClick={() => setMenuOpen(false)}>
              O que fazer
            </a>
            <a href="#restaurantes" onClick={() => setMenuOpen(false)}>
              Restaurantes
            </a>
            <a href="#agenda" onClick={() => setMenuOpen(false)}>
              Agenda
            </a>
            <a href="#planeje" onClick={() => setMenuOpen(false)}>
              Planeje sua visita
            </a>
            <a href="#prefeitura" onClick={() => setMenuOpen(false)}>
              Prefeitura
            </a>
            <a href="#ajuda" onClick={() => setMenuOpen(false)}>
              Ajuda
            </a>
          </nav>
        )}
      </header>

      <main id="conteudo">
        <section className="hero" id="inicio" aria-labelledby="hero-title">
          <Image
            alt="Vista panorâmica de uma cidade histórica brasileira"
            fill
            priority
            sizes="100vw"
            src={images.hero}
          />
          <div className="hero-overlay" />
          <div className="container hero-content">
            <p className="eyebrow light">
              <span /> SEU PRÓXIMO DESTINO COMEÇA AQUI
            </p>
            <h1 id="hero-title">
              Uma cidade.
              <br />
              <em>Mil histórias</em> para viver.
            </h1>
            <p className="hero-copy">
              Descubra os lugares, os sabores e as pessoas que fazem daqui um destino inesquecível.
            </p>
            <form className="search-box" onSubmit={submitRestaurantSearch} role="search">
              <Icon name="search" size={22} />
              <label className="sr-only" htmlFor="site-search">
                Buscar restaurantes tradicionais em Paulista
              </label>
              <input
                id="site-search"
                onChange={(event) => setRestaurantQuery(event.target.value)}
                placeholder="Busque restaurantes, sabores ou bairros"
                type="search"
                value={restaurantQuery}
              />
              <button type="submit">
                Buscar <Icon name="arrow" size={18} />
              </button>
            </form>
            <a className="discover-link" href="#explorar">
              COMECE A EXPLORAR{' '}
              <span>
                <Icon name="arrow" size={18} />
              </span>
            </a>
          </div>
          <div className="hero-caption">
            <Icon name="location" size={15} /> Centro Histórico • Nossa Cidade
          </div>
        </section>

        <section className="explore section-pad" id="explorar" aria-labelledby="explore-title">
          <div className="container">
            <div className="section-heading split-heading">
              <div>
                <p className="eyebrow">
                  <span /> ENCONTRE SEU ROTEIRO
                </p>
                <h2 id="explore-title">
                  Viva a cidade
                  <br />
                  <em>do seu jeito.</em>
                </h2>
              </div>
              <p>
                Tem sempre algo especial esperando por você. Escolha por onde começar e deixe a
                cidade surpreender.
              </p>
            </div>
            <div className="category-grid">
              {categories.map((item, index) => (
                <a className="category-card" href="#agenda" key={item.label}>
                  <span className={`category-icon accent-${index + 1}`}>
                    <Icon name={item.icon} size={27} />
                  </span>
                  <span>
                    <strong>{item.label}</strong>
                    <small>{item.text}</small>
                  </span>
                  <span className="round-arrow">
                    <Icon name="chevron" size={18} />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section
          className="bg-[#fffdf8] py-[110px] max-[760px]:py-[78px]"
          id="restaurantes"
          aria-labelledby="restaurants-title"
        >
          <div className="container">
            <div className="grid items-stretch gap-0 overflow-hidden bg-[#123f68] lg:grid-cols-[0.88fr_1.12fr]">
              <div className="relative min-h-[360px] lg:min-h-[480px]">
                <Image
                  alt="Mesa com peixes, caldinho e acompanhamentos da culinária litorânea pernambucana"
                  fill
                  sizes="(max-width: 1024px) 100vw, 44vw"
                  src="/images/restaurantes-paulista.png"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#092c4d]/55 to-transparent" />
                <p className="absolute bottom-7 left-7 flex items-center gap-2 text-[10px] font-bold tracking-[0.12em] text-white/80 uppercase">
                  <Icon name="location" size={15} /> Paulista • Pernambuco
                </p>
              </div>

              <div className="flex flex-col justify-center px-7 py-12 md:px-12 lg:px-16">
                <p className="eyebrow light">
                  <span /> SABORES DE PAULISTA
                </p>
                <h2
                  className="text-[clamp(42px,5.2vw,68px)] leading-[0.95] font-semibold tracking-[-0.045em] text-white"
                  id="restaurants-title"
                >
                  Tradição servida
                  <br />
                  <em className="text-[#f4bf32]">à mesa.</em>
                </h2>
                <p className="mt-6 max-w-[540px] text-sm leading-7 text-white/70">
                  Encontre restaurantes de Paulista pelo nome, tipo de cozinha ou bairro e descubra
                  os sabores que fazem parte da vida local.
                </p>

                <form
                  className="mt-8 flex min-h-16 bg-white p-2 max-sm:flex-col"
                  onSubmit={submitRestaurantSearch}
                  role="search"
                >
                  <label className="sr-only" htmlFor="restaurant-search">
                    Filtrar restaurantes
                  </label>
                  <span className="flex items-center pl-3 text-[#123f68] max-sm:hidden">
                    <Icon name="search" size={21} />
                  </span>
                  <input
                    className="min-w-0 flex-1 px-3 py-3 text-sm text-[#173044] outline-none"
                    id="restaurant-search"
                    onChange={(event) => setRestaurantQuery(event.target.value)}
                    placeholder="Ex.: frutos do mar, Janga..."
                    ref={restaurantSearchRef}
                    type="search"
                    value={restaurantQuery}
                  />
                  <button
                    className="flex items-center justify-center gap-3 bg-[#f4bf32] px-6 py-3 text-sm font-bold text-[#092c4d] transition hover:bg-[#f8cb52]"
                    type="submit"
                  >
                    Buscar <Icon name="arrow" size={17} />
                  </button>
                </form>
              </div>
            </div>

            <div className="mt-10 flex items-end justify-between gap-5 max-sm:items-start max-sm:flex-col">
              <div>
                <p className="text-[11px] font-bold tracking-[0.16em] text-[#ee6f55] uppercase">
                  Guia gastronômico
                </p>
                <p className="mt-2 text-sm text-[#66747c]" aria-live="polite">
                  {filteredRestaurants.length}{' '}
                  {filteredRestaurants.length === 1
                    ? 'restaurante encontrado'
                    : 'restaurantes encontrados'}
                  {restaurantQuery.trim() ? ` para “${restaurantQuery.trim()}”` : ''}
                </p>
              </div>
              {restaurantQuery && (
                <button
                  className="text-xs font-bold text-[#123f68] underline decoration-[#f4bf32] decoration-2 underline-offset-4"
                  onClick={() => {
                    setRestaurantQuery('')
                    restaurantSearchRef.current?.focus()
                  }}
                  type="button"
                >
                  Limpar busca
                </button>
              )}
            </div>

            {filteredRestaurants.length > 0 ? (
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {filteredRestaurants.map((restaurant, index) => (
                  <article
                    className="group border border-[#e8e5dd] bg-white p-6 transition hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(14,52,80,0.1)]"
                    key={restaurant.name}
                  >
                    <div className="flex items-start gap-5">
                      <span
                        className={`grid h-12 w-12 shrink-0 place-items-center rounded-full accent-${(index % 3) + 1}`}
                      >
                        <Icon name="food" size={23} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold tracking-[0.12em] text-[#ee6f55] uppercase">
                          {restaurant.cuisine}
                        </p>
                        <h3 className="mt-2 text-xl font-bold text-[#123f68]">{restaurant.name}</h3>
                        <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-[#66747c]">
                          <span className="mt-0.5 text-[#123f68]">
                            <Icon name="location" size={15} />
                          </span>
                          {restaurant.address} • {restaurant.neighborhood}
                        </p>
                        <a
                          className="mt-5 inline-flex items-center gap-2 border-b-2 border-[#f4bf32] pb-1 text-[11px] font-bold tracking-[0.08em] text-[#123f68] uppercase"
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name}, Paulista, Pernambuco`)}`}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Ver no mapa <Icon name="arrow" size={15} />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-6 border border-dashed border-[#d9ddd9] bg-[#f7f3ea] px-6 py-12 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#dcebf2] text-[#123f68]">
                  <Icon name="search" size={22} />
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#123f68]">
                  Nenhum restaurante encontrado
                </h3>
                <p className="mt-2 text-sm text-[#66747c]">
                  Tente buscar por outro nome, especialidade ou bairro de Paulista.
                </p>
              </div>
            )}

            <p className="mt-5 text-[11px] leading-5 text-[#66747c]">
              Informações de localização para orientação turística. Confirme horários e serviços
              diretamente com o estabelecimento antes da visita.
            </p>
          </div>
        </section>

        <section className="agenda section-pad" id="agenda" aria-labelledby="agenda-title">
          <div className="container">
            <div className="section-heading agenda-heading">
              <div>
                <p className="eyebrow light">
                  <span /> A CIDADE ACONTECE
                </p>
                <h2 id="agenda-title">
                  Próximos
                  <br />
                  <em>eventos.</em>
                </h2>
              </div>
              <div className="carousel-controls" aria-label="Controles do carrossel">
                <button onClick={() => moveCarousel(-1)} aria-label="Evento anterior">
                  <Icon name="chevron" size={20} />
                </button>
                <button onClick={() => moveCarousel(1)} aria-label="Próximo evento">
                  <Icon name="chevron" size={20} />
                </button>
              </div>
            </div>

            <div className="event-track" ref={carouselRef}>
              {events.map((event) => (
                <article className="event-card" data-event-card key={event.title}>
                  <div className="event-image">
                    <Image alt="" fill sizes="(max-width: 760px) 88vw, 33vw" src={event.image} />
                    <time dateTime="2025-06-14">
                      <strong>{event.date.split(' ')[0]}</strong>
                      <span>{event.date.split(' ')[1]}</span>
                    </time>
                    <span className="event-tag">{event.category}</span>
                  </div>
                  <div className="event-info">
                    <h3>{event.title}</h3>
                    <p>{event.text}</p>
                    <a href="#contato">
                      Ver detalhes <Icon name="arrow" size={16} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
            <a className="text-link light-link" href="#contato">
              VER A AGENDA COMPLETA <Icon name="arrow" size={18} />
            </a>
          </div>
        </section>

        <section className="planning section-pad" id="planeje" aria-labelledby="planning-title">
          <div className="container planning-grid">
            <div className="planning-content">
              <p className="eyebrow">
                <span /> TUDO PARA A SUA VIAGEM
              </p>
              <h2 id="planning-title">
                Planeje.
                <br />
                <em>Chegue. Viva.</em>
              </h2>
              <p>
                Informações essenciais para aproveitar a cidade com tranquilidade, do primeiro passo
                até a última lembrança.
              </p>
              <div className="planning-links">
                <a href="#como-chegar">
                  <span>
                    <Icon name="compass" />
                  </span>
                  <strong>Como chegar</strong>
                  <Icon name="chevron" />
                </a>
                <a href="#onde-ficar">
                  <span>
                    <Icon name="landmark" />
                  </span>
                  <strong>Onde ficar</strong>
                  <Icon name="chevron" />
                </a>
                <a href="#restaurantes">
                  <span>
                    <Icon name="food" />
                  </span>
                  <strong>Onde comer</strong>
                  <Icon name="chevron" />
                </a>
                <a href="#comercio">
                  <span>
                    <Icon name="store" />
                  </span>
                  <strong>Comércio local</strong>
                  <Icon name="chevron" />
                </a>
              </div>
            </div>
            <div className="planning-photo">
              <Image
                alt="Casas coloridas em uma rua histórica"
                height={800}
                sizes="(max-width: 760px) 100vw, 55vw"
                src={images.culture}
                width={1200}
              />
              <div className="photo-note">
                <span>
                  <Icon name="location" size={19} />
                </span>
                <p>
                  <strong>Leve a cidade com você</strong>
                  <small>Salve seus lugares favoritos ao entrar.</small>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="public-services" id="prefeitura" aria-labelledby="services-title">
          <div className="container services-grid">
            <div>
              <p className="eyebrow light">
                <span /> CANAL DIRETO
              </p>
              <h2 id="services-title">
                Cidade feita
                <br />
                <em>para todos.</em>
              </h2>
            </div>
            <div className="service-links">
              <a href="#contato">
                <span>01</span>
                <strong>Fale com a Prefeitura</strong>
                <Icon name="arrow" />
              </a>
              <a href="#contato">
                <span>02</span>
                <strong>Secretaria de Turismo</strong>
                <Icon name="arrow" />
              </a>
              <a href="#contato">
                <span>03</span>
                <strong>Contatos úteis</strong>
                <Icon name="arrow" />
              </a>
              <a href="#contato">
                <span>04</span>
                <strong>Divulgue seu evento</strong>
                <Icon name="arrow" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer id="contato">
        <div className="container footer-top">
          <div className="footer-brand">
            <a className="brand brand-light" href="#inicio">
              <span className="brand-mark">
                <Icon name="location" size={22} />
              </span>
              <span>
                <strong>DESCUBRA</strong>
                <small>NOSSA CIDADE</small>
              </span>
            </a>
            <p>Um convite para viver tudo o que a nossa cidade tem de melhor.</p>
          </div>
          <div>
            <h3>Explore</h3>
            <a href="#explorar">O que fazer</a>
            <a href="#agenda">Agenda</a>
            <a href="#planeje">Planeje sua visita</a>
          </div>
          <div id="ajuda">
            <h3>Informações</h3>
            <a href="#prefeitura">Prefeitura</a>
            <a href="#contato">Contatos úteis</a>
            <a href="#contato">Central de ajuda</a>
          </div>
          <div>
            <h3>Para parceiros</h3>
            <a href="#contato">Vendedores locais</a>
            <a href="#contato">Organizadores de festas</a>
            <a href="#contato">Cadastrar evento</a>
          </div>
        </div>
        <div className="container footer-bottom">
          <p>© 2025 Portal Oficial de Turismo. Todos os direitos reservados.</p>
          <div>
            <a href="#privacidade">Privacidade</a>
            <a href="#termos">Termos de uso</a>
            <a href="#acessibilidade">Acessibilidade</a>
          </div>
        </div>
      </footer>
    </div>
  )
}

```

## Estilos globais, autenticação e área restrita

**Arquivo original:** `src/app/(frontend)/styles.css`

```css
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:ital,opsz,wght@1,9..144,500&display=swap');
@import 'tailwindcss';

.figma-custom-code-fragment {
  display: contents;
}

.figma-bypass-link {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 2147483647;
  transform: translateY(-150%);
  border-radius: 6px;
  background: #111827;
  color: #fff;
  padding: 8px 12px;
  font:
    600 14px/1.2 system-ui,
    sans-serif;
  text-decoration: none;
}

.figma-bypass-link:focus {
  transform: translateY(0);
}

:root {
  --blue: #123f68;
  --blue-deep: #092c4d;
  --blue-light: #dcebf2;
  --yellow: #f4bf32;
  --coral: #ee6f55;
  --green: #568768;
  --cream: #f7f3ea;
  --white: #fffdf8;
  --ink: #173044;
  --muted: #66747c;
  --line: #d9ddd9;
}

@theme {
  --color-cream: var(--cream);
  --color-ink: var(--ink);
}

@layer base {
  html {
    scroll-behavior: smooth;
  }
  body {
    font-family: 'DM Sans', sans-serif;
    background: var(--cream);
    color: var(--ink);
  }
  button,
  a {
    -webkit-tap-highlight-color: transparent;
  }
  a {
    text-decoration: none;
  }
  button {
    cursor: pointer;
  }
  img {
    display: block;
  }
  ::selection {
    background: var(--yellow);
    color: var(--blue-deep);
  }
}

.container {
  width: min(1180px, calc(100% - 48px));
  margin-inline: auto;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.skip-link {
  position: fixed;
  z-index: 100;
  top: 10px;
  left: 10px;
  transform: translateY(-150%);
  background: var(--yellow);
  color: var(--blue-deep);
  padding: 10px 16px;
  font-weight: 700;
}
.skip-link:focus {
  transform: translateY(0);
}

.site-header {
  height: 78px;
  background: rgba(255, 253, 248, 0.96);
  border-bottom: 1px solid rgba(12, 50, 78, 0.1);
  position: sticky;
  top: 0;
  z-index: 50;
  backdrop-filter: blur(14px);
}
.nav-shell {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--blue);
  line-height: 1;
  flex-shrink: 0;
}
.brand-mark {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  color: var(--blue);
  background: var(--yellow);
  border-radius: 50% 50% 50% 15%;
  transform: rotate(-8deg);
}
.brand-mark svg {
  transform: rotate(8deg);
}
.brand strong {
  display: block;
  font-size: 16px;
  letter-spacing: 0.1em;
}
.brand small {
  display: block;
  margin-top: 4px;
  font-size: 9px;
  letter-spacing: 0.32em;
  font-weight: 700;
}
.desktop-nav {
  display: flex;
  align-items: center;
  gap: 28px;
  height: 100%;
}
.desktop-nav a {
  position: relative;
  display: grid;
  align-items: center;
  height: 100%;
  font-size: 13px;
  color: #385164;
  font-weight: 600;
  white-space: nowrap;
}
.desktop-nav a::after {
  content: '';
  position: absolute;
  height: 3px;
  left: 0;
  right: 0;
  bottom: -1px;
  background: var(--yellow);
  transform: scaleX(0);
  transition: transform 0.25s ease;
}
.desktop-nav a:hover::after,
.desktop-nav a.active::after {
  transform: scaleX(1);
}
.nav-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}
.help-link {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--blue);
  font-size: 13px;
  font-weight: 600;
}
.login-button {
  display: flex;
  align-items: center;
  gap: 7px;
  background: var(--blue);
  color: white;
  padding: 11px 17px;
  border-radius: 3px;
  font-size: 13px;
  font-weight: 700;
  transition:
    background 0.2s,
    transform 0.2s;
}
.login-button:hover {
  background: var(--blue-deep);
  transform: translateY(-1px);
}
.menu-button {
  display: none;
  border: 0;
  background: transparent;
  color: var(--blue);
  padding: 8px;
}
.mobile-nav {
  background: var(--white);
  border-top: 1px solid var(--line);
  box-shadow: 0 16px 24px rgba(9, 44, 77, 0.12);
  padding: 12px 24px 22px;
}
.mobile-nav a {
  display: block;
  color: var(--blue);
  font-weight: 600;
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.hero {
  min-height: 700px;
  height: calc(100vh - 78px);
  max-height: 820px;
  position: relative;
  overflow: hidden;
  color: white;
  display: flex;
  align-items: center;
}
.hero > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 45%;
}
.hero-overlay {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      90deg,
      rgba(4, 33, 57, 0.92) 0%,
      rgba(5, 38, 64, 0.72) 42%,
      rgba(7, 41, 65, 0.15) 78%
    ),
    linear-gradient(0deg, rgba(5, 30, 48, 0.35), transparent 45%);
}
.hero-content {
  position: relative;
  z-index: 2;
  padding-bottom: 30px;
}
.eyebrow {
  color: var(--blue);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.2em;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}
.eyebrow span {
  display: inline-block;
  height: 3px;
  width: 28px;
  background: var(--yellow);
}
.eyebrow.light {
  color: rgba(255, 255, 255, 0.82);
}
.hero h1,
.section-heading h2,
.planning h2,
.public-services h2 {
  font-size: clamp(48px, 6.2vw, 84px);
  line-height: 0.95;
  letter-spacing: -0.045em;
  font-weight: 600;
  max-width: 800px;
}
em {
  font-family: 'Fraunces', serif;
  font-weight: 500;
}
.hero h1 em {
  color: var(--yellow);
}
.hero-copy {
  font-size: 18px;
  line-height: 1.65;
  max-width: 540px;
  color: rgba(255, 255, 255, 0.86);
  margin-top: 26px;
}
.search-box {
  width: min(610px, 100%);
  min-height: 64px;
  display: flex;
  align-items: center;
  color: var(--blue);
  background: white;
  margin-top: 34px;
  padding: 7px 7px 7px 20px;
  box-shadow: 0 18px 35px rgba(3, 25, 42, 0.2);
}
.search-box input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  padding: 10px 13px;
  font-size: 14px;
  color: var(--ink);
}
.search-box button {
  border: 0;
  align-self: stretch;
  background: var(--yellow);
  color: var(--blue-deep);
  padding: 0 22px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 700;
}
.discover-link {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  margin-top: 28px;
  color: white;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.15em;
}
.discover-link span {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 50%;
  transition: background 0.2s;
}
.discover-link:hover span {
  background: var(--yellow);
  color: var(--blue);
  border-color: var(--yellow);
}
.hero-caption {
  position: absolute;
  z-index: 2;
  right: 30px;
  bottom: 24px;
  font-size: 10px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: rgba(255, 255, 255, 0.7);
  letter-spacing: 0.08em;
}

.section-pad {
  padding: 110px 0;
}
.section-heading h2,
.planning h2,
.public-services h2 {
  color: var(--blue);
  font-size: clamp(42px, 5.2vw, 68px);
}
.section-heading h2 em,
.planning h2 em {
  color: var(--coral);
}
.split-heading {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  align-items: end;
  gap: 80px;
}
.split-heading > p {
  color: var(--muted);
  line-height: 1.75;
  font-size: 15px;
  max-width: 450px;
  margin-bottom: 4px;
}
.category-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-top: 56px;
}
.category-card {
  background: var(--white);
  border: 1px solid #e8e5dd;
  min-height: 150px;
  padding: 24px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  color: var(--blue);
  transition:
    transform 0.25s,
    box-shadow 0.25s;
}
.category-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 16px 32px rgba(14, 52, 80, 0.1);
}
.category-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: grid;
  place-items: center;
}
.accent-1 {
  background: #dceaf1;
  color: var(--blue);
}
.accent-2 {
  background: #e4ecdd;
  color: var(--green);
}
.accent-3 {
  background: #f8e5d3;
  color: #b65a31;
}
.accent-4 {
  background: #f7e2da;
  color: var(--coral);
}
.category-card strong {
  display: block;
  margin-top: 18px;
  font-size: 15px;
}
.category-card small {
  display: block;
  color: var(--muted);
  margin-top: 5px;
  font-size: 12px;
}
.round-arrow {
  position: absolute;
  right: 18px;
  bottom: 22px;
  width: 30px;
  height: 30px;
  border: 1px solid var(--line);
  border-radius: 50%;
  display: grid;
  place-items: center;
}

.agenda {
  background: var(--blue);
  overflow: hidden;
  color: white;
}
.agenda-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}
.agenda-heading h2 {
  color: white;
}
.agenda-heading h2 em {
  color: var(--yellow);
}
.carousel-controls {
  display: flex;
  gap: 10px;
  padding-bottom: 5px;
}
.carousel-controls button {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: white;
  background: transparent;
  border-radius: 50%;
}
.carousel-controls button:first-child {
  transform: rotate(180deg);
}
.carousel-controls button:hover {
  color: var(--blue);
  background: var(--yellow);
  border-color: var(--yellow);
}
.event-track {
  display: flex;
  gap: 24px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  margin-top: 50px;
  padding-bottom: 8px;
}
.event-track::-webkit-scrollbar {
  display: none;
}
.event-card {
  flex: 0 0 calc((100% - 48px) / 3);
  min-width: 290px;
  background: var(--white);
  color: var(--ink);
  scroll-snap-align: start;
}
.event-image {
  height: 225px;
  position: relative;
  overflow: hidden;
}
.event-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}
.event-card:hover .event-image img {
  transform: scale(1.045);
}
.event-image time {
  position: absolute;
  left: 16px;
  top: 16px;
  width: 50px;
  height: 55px;
  display: grid;
  place-content: center;
  text-align: center;
  background: var(--yellow);
  color: var(--blue-deep);
  line-height: 1;
}
.event-image time strong {
  font-size: 18px;
}
.event-image time span {
  font-size: 9px;
  font-weight: 700;
  margin-top: 5px;
  letter-spacing: 0.1em;
}
.event-tag {
  position: absolute;
  right: 13px;
  bottom: 12px;
  padding: 6px 10px;
  background: rgba(8, 40, 65, 0.85);
  color: white;
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
}
.event-info {
  padding: 24px;
}
.event-info h3 {
  color: var(--blue);
  font-size: 20px;
  font-weight: 700;
}
.event-info p {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
  margin-top: 10px;
  min-height: 42px;
}
.event-info a {
  color: var(--blue);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin-top: 20px;
}
.text-link {
  display: inline-flex;
  align-items: center;
  gap: 13px;
  margin-top: 42px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.15em;
}
.light-link {
  color: white;
  border-bottom: 1px solid rgba(255, 255, 255, 0.35);
  padding-bottom: 8px;
}

.planning-grid {
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  gap: 90px;
  align-items: center;
}
.planning-content > p:not(.eyebrow) {
  color: var(--muted);
  max-width: 470px;
  line-height: 1.75;
  margin-top: 25px;
}
.planning-links {
  margin-top: 35px;
  border-top: 1px solid var(--line);
}
.planning-links a {
  min-height: 66px;
  display: flex;
  align-items: center;
  gap: 14px;
  border-bottom: 1px solid var(--line);
  color: var(--blue);
}
.planning-links a > span {
  color: var(--coral);
}
.planning-links strong {
  flex: 1;
  font-size: 14px;
}
.planning-links a > svg {
  transition: transform 0.2s;
}
.planning-links a:hover > svg {
  transform: translateX(4px);
}
.planning-photo {
  position: relative;
  padding: 0 0 45px 45px;
}
.planning-photo::before {
  content: '';
  position: absolute;
  left: 0;
  bottom: 0;
  width: 72%;
  height: 75%;
  background: var(--yellow);
}
.planning-photo > img {
  position: relative;
  width: 100%;
  height: 560px;
  object-fit: cover;
}
.photo-note {
  position: absolute;
  right: -15px;
  bottom: 8px;
  background: var(--white);
  padding: 18px 22px;
  width: 280px;
  display: flex;
  gap: 13px;
  align-items: center;
  box-shadow: 0 18px 35px rgba(12, 46, 70, 0.15);
}
.photo-note > span {
  flex: 0 0 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--blue-light);
  color: var(--blue);
}
.photo-note strong,
.photo-note small {
  display: block;
}
.photo-note strong {
  font-size: 13px;
  color: var(--blue);
}
.photo-note small {
  color: var(--muted);
  font-size: 10px;
  margin-top: 4px;
}

.public-services {
  background: var(--coral);
  color: white;
  padding: 85px 0;
}
.services-grid {
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  gap: 100px;
  align-items: center;
}
.public-services h2 {
  color: white;
}
.public-services h2 em {
  color: var(--blue-deep);
}
.service-links {
  border-top: 1px solid rgba(255, 255, 255, 0.35);
}
.service-links a {
  min-height: 65px;
  color: white;
  display: flex;
  align-items: center;
  gap: 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.35);
}
.service-links span {
  font-size: 10px;
  opacity: 0.7;
}
.service-links strong {
  flex: 1;
  font-size: 14px;
}
.service-links svg {
  transition: transform 0.2s;
}
.service-links a:hover svg {
  transform: translateX(6px);
}

footer {
  background: var(--blue-deep);
  color: white;
  padding-top: 70px;
}
.footer-top {
  display: grid;
  grid-template-columns: 1.5fr repeat(3, 1fr);
  gap: 55px;
  padding-bottom: 65px;
}
.brand-light {
  color: white;
}
.footer-brand p {
  color: rgba(255, 255, 255, 0.58);
  max-width: 260px;
  font-size: 13px;
  line-height: 1.7;
  margin-top: 22px;
}
.footer-top h3 {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--yellow);
  margin-bottom: 18px;
}
.footer-top > div > a:not(.brand) {
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
  display: block;
  padding: 6px 0;
}
.footer-top > div > a:hover {
  color: white;
}
.footer-bottom {
  min-height: 70px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.42);
  font-size: 10px;
}
.footer-bottom div {
  display: flex;
  gap: 24px;
}
.footer-bottom a {
  color: inherit;
}

@media (max-width: 1050px) {
  .desktop-nav {
    display: none;
  }
  .menu-button {
    display: block;
  }
  .category-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .event-card {
    flex-basis: calc((100% - 24px) / 2);
  }
}

@media (max-width: 760px) {
  .container {
    width: min(100% - 32px, 600px);
  }
  .site-header {
    height: 68px;
  }
  .help-link {
    display: none;
  }
  .login-button {
    padding: 10px 12px;
  }
  .login-button svg {
    display: none;
  }
  .brand-mark {
    width: 36px;
    height: 36px;
  }
  .hero {
    height: auto;
    min-height: 690px;
    max-height: none;
  }
  .hero-overlay {
    background:
      linear-gradient(90deg, rgba(4, 33, 57, 0.94), rgba(5, 38, 64, 0.55)),
      linear-gradient(0deg, rgba(5, 30, 48, 0.45), transparent 45%);
  }
  .hero-content {
    padding: 75px 0;
  }
  .hero h1 {
    font-size: 49px;
  }
  .hero-copy {
    font-size: 16px;
  }
  .search-box {
    align-items: center;
    flex-wrap: wrap;
    padding: 12px;
  }
  .search-box input {
    width: calc(100% - 30px);
  }
  .search-box button {
    width: 100%;
    height: 48px;
    margin-top: 8px;
    justify-content: center;
  }
  .hero-caption {
    display: none;
  }
  .section-pad {
    padding: 78px 0;
  }
  .split-heading,
  .planning-grid,
  .services-grid {
    grid-template-columns: 1fr;
    gap: 35px;
  }
  .split-heading {
    align-items: start;
  }
  .category-grid {
    grid-template-columns: 1fr;
    margin-top: 36px;
  }
  .category-card {
    min-height: 130px;
  }
  .agenda-heading {
    align-items: flex-end;
  }
  .agenda-heading h2 {
    font-size: 48px;
  }
  .event-track {
    margin-right: -16px;
  }
  .event-card {
    flex-basis: 88%;
  }
  .planning-photo {
    padding: 0 0 30px 24px;
  }
  .planning-photo > img {
    height: 430px;
  }
  .photo-note {
    right: -5px;
    width: 260px;
  }
  .services-grid {
    gap: 40px;
  }
  .footer-top {
    grid-template-columns: 1fr 1fr;
  }
  .footer-brand {
    grid-column: 1 / -1;
  }
  .footer-bottom {
    padding: 22px 0;
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }
}

@media (max-width: 420px) {
  .brand strong {
    font-size: 13px;
  }
  .brand small {
    font-size: 7px;
  }
  .login-button {
    font-size: 12px;
  }
  .hero h1 {
    font-size: 42px;
  }
  .section-heading h2,
  .planning h2,
  .public-services h2 {
    font-size: 42px;
  }
  .footer-top {
    grid-template-columns: 1fr;
  }
  .footer-brand {
    grid-column: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}

/* Fluxo de autenticação */
.auth-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(360px, 46%) 1fr;
  background: var(--cream);
}

.auth-visual {
  min-height: 100vh;
  position: sticky;
  top: 0;
  overflow: hidden;
  padding: 48px;
  color: white;
  background: url('https://images.unsplash.com/photo-1621945956653-54642cf7b301?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHw2fHxCcmF6aWwlMjBjb2xvbmlhbCUyMGNvbG9yZnVsJTIwdG91cmlzbXxlbnwxfHx8fDE3OTMyNzk2MDB8MA&ixlib=rb-4.1.0&q=85&w=1400')
    center / cover;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.auth-visual-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(5, 35, 58, 0.52), rgba(5, 35, 58, 0.88));
}

.auth-brand,
.auth-visual-copy,
.auth-photo-credit {
  position: relative;
  z-index: 1;
}
.auth-visual-copy {
  margin: auto 0;
  max-width: 510px;
}
.auth-visual-copy h2 {
  font-size: clamp(46px, 5vw, 72px);
  line-height: 0.98;
  letter-spacing: -0.045em;
  font-weight: 600;
}
.auth-visual-copy h2 em {
  color: var(--yellow);
}
.auth-visual-copy > p:last-child {
  max-width: 430px;
  margin-top: 24px;
  color: rgba(255, 255, 255, 0.76);
  line-height: 1.75;
}
.auth-photo-credit {
  font-size: 10px;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.55);
}
.auth-pin {
  font-size: 12px;
}

.auth-panel {
  position: relative;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 80px clamp(32px, 8vw, 120px);
}

.back-home {
  position: absolute;
  top: 34px;
  right: 42px;
  color: var(--blue);
  font-size: 12px;
  font-weight: 700;
}

.auth-card {
  width: min(100%, 500px);
}
.auth-card h1 {
  color: var(--blue);
  font-size: clamp(42px, 5vw, 64px);
  line-height: 0.98;
  letter-spacing: -0.045em;
  font-weight: 600;
}
.auth-card h1 em {
  color: var(--coral);
}
.auth-intro {
  color: var(--muted);
  line-height: 1.7;
  font-size: 14px;
  max-width: 440px;
  margin-top: 20px;
}
.auth-form {
  margin-top: 30px;
}
.auth-field {
  margin-top: 18px;
}
.auth-field > label {
  display: block;
  margin-bottom: 8px;
  color: var(--blue);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.auth-input-wrap {
  position: relative;
}
.auth-input-wrap input {
  width: 100%;
  min-height: 54px;
  border: 1px solid var(--line);
  background: var(--white);
  color: var(--ink);
  outline: none;
  padding: 0 90px 0 16px;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}
.auth-input-wrap input:focus {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(18, 63, 104, 0.08);
}
.auth-input-wrap input::placeholder {
  color: #9ba3a6;
}
.password-rules {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px 16px;
  margin-top: 10px;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.4;
  list-style: none;
}
.password-rules li {
  position: relative;
  padding-left: 14px;
}
.password-rules li::before {
  content: '';
  position: absolute;
  top: 0.45em;
  left: 0;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--yellow);
}
.password-toggle {
  position: absolute;
  right: 13px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--blue);
  background: transparent;
  border: 0;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.terms-check {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 18px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.5;
}
.terms-check input {
  width: 16px;
  height: 16px;
  margin-top: 1px;
  accent-color: var(--blue);
}
.terms-check a {
  color: var(--blue);
  font-weight: 700;
  text-decoration: underline;
}
.auth-submit {
  width: 100%;
  min-height: 56px;
  margin-top: 22px;
  border: 0;
  background: var(--yellow);
  color: var(--blue-deep);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 700;
  transition:
    background 0.2s,
    transform 0.2s;
}
.auth-submit:hover {
  background: #f8cb52;
  transform: translateY(-1px);
}
.auth-submit:disabled {
  opacity: 0.65;
  cursor: wait;
}
.forgot-link {
  display: block;
  width: fit-content;
  margin: 15px 0 0 auto;
  color: var(--blue);
  font-size: 12px;
  font-weight: 700;
}
.auth-switch {
  text-align: center;
  margin-top: 26px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 12px;
}
.auth-switch a {
  color: var(--blue);
  font-weight: 700;
}
.form-message {
  margin-top: 16px;
  padding: 12px 14px;
  font-size: 12px;
  line-height: 1.5;
  border-left: 3px solid;
}
.form-message.error {
  background: #fceae6;
  color: #8c3425;
  border-color: var(--coral);
}
.form-message.success {
  background: #e4eee5;
  color: #356044;
  border-color: var(--green);
}
.auth-security {
  position: absolute;
  bottom: 25px;
  color: #94a0a5;
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
}
.invalid-reset .auth-submit {
  text-decoration: none;
}

/* Área restrita */
.restricted-page {
  min-height: 100vh;
  background: var(--cream);
}
.restricted-header {
  height: 78px;
  padding: 0 max(24px, calc((100vw - 1180px) / 2));
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--white);
  border-bottom: 1px solid var(--line);
}
.logout-button {
  border: 1px solid var(--blue);
  background: transparent;
  color: var(--blue);
  padding: 11px 18px;
  font-size: 12px;
  font-weight: 700;
}
.logout-button:hover {
  background: var(--blue);
  color: white;
}
.restricted-hero {
  padding: 100px max(24px, calc((100vw - 1180px) / 2));
  color: white;
  background: var(--blue);
}
.restricted-hero h1 {
  font-size: clamp(48px, 6vw, 78px);
  line-height: 0.98;
  letter-spacing: -0.045em;
  font-weight: 600;
}
.restricted-hero h1 em {
  color: var(--yellow);
}
.restricted-hero > p:last-child {
  max-width: 570px;
  margin-top: 25px;
  color: rgba(255, 255, 255, 0.72);
  line-height: 1.7;
}
.restricted-content {
  width: min(1180px, calc(100% - 48px));
  margin: 0 auto;
  padding: 90px 0;
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  gap: 90px;
  align-items: start;
}
.restricted-content h2 {
  color: var(--blue);
  font-size: clamp(42px, 5vw, 64px);
  line-height: 0.98;
  letter-spacing: -0.04em;
  font-weight: 600;
}
.restricted-content h2 em {
  color: var(--coral);
}
.empty-history {
  background: var(--white);
  border: 1px solid #e8e5dd;
  padding: 55px;
}
.empty-history > span {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--blue-light);
  color: var(--blue);
  font-size: 26px;
}
.empty-history h3 {
  color: var(--blue);
  font-size: 22px;
  margin-top: 22px;
}
.empty-history p {
  color: var(--muted);
  line-height: 1.7;
  font-size: 14px;
  margin-top: 10px;
  max-width: 480px;
}
.empty-history a {
  display: inline-block;
  color: var(--blue);
  font-weight: 700;
  font-size: 12px;
  margin-top: 24px;
  border-bottom: 2px solid var(--yellow);
  padding-bottom: 5px;
}

@media (max-width: 820px) {
  .auth-page {
    grid-template-columns: 1fr;
  }
  .auth-visual {
    min-height: 310px;
    position: relative;
    padding: 28px 24px;
  }
  .auth-visual-copy {
    margin: auto 0 0;
  }
  .auth-visual-copy h2 {
    font-size: 42px;
  }
  .auth-visual-copy > p:last-child,
  .auth-photo-credit {
    display: none;
  }
  .auth-panel {
    min-height: auto;
    padding: 76px 24px 65px;
  }
  .back-home {
    top: 25px;
    right: 24px;
  }
  .auth-security {
    position: static;
    margin-top: 55px;
  }
  .restricted-header {
    height: 68px;
    padding-inline: 16px;
  }
  .logout-button {
    padding: 9px 12px;
  }
  .restricted-content {
    grid-template-columns: 1fr;
    gap: 35px;
    padding: 65px 0;
  }
  .empty-history {
    padding: 32px 24px;
  }
}

```
