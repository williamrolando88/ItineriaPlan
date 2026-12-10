import AuthLayout from '~/layouts/auth'
import { Form } from '@adonisjs/inertia/react'
import { Head } from '@inertiajs/react'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { getCopy } from '~/i18n'

export default function Login() {
  const t = getCopy().auth

  return (
    <>
      <Head title={t.loginTitle} />
      <h1 className="text-balance font-serif text-[28px] leading-tight tracking-tight text-foreground">
        {t.welcomeHeading}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">{t.welcomeSubtitle}</p>

      <Form route="session.store">
        {({ errors, processing }) => (
          <div className="mt-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">{t.emailLabel}</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder={t.emailPlaceholder}
                aria-invalid={errors.email ? 'true' : 'false'}
              />
              {errors.email && (
                <span className="text-[12.5px] text-destructive">{errors.email}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">{t.passwordLabel}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder={t.passwordPlaceholder}
                aria-invalid={errors.password ? 'true' : 'false'}
              />
              {errors.password && (
                <span className="text-[12.5px] text-destructive">{errors.password}</span>
              )}
            </div>

            <Button type="submit" className="mt-1 w-full" disabled={processing}>
              {processing ? t.submittingLabel : t.submitLabel}
            </Button>
          </div>
        )}
      </Form>
    </>
  )
}

Login.layout = [AuthLayout]
