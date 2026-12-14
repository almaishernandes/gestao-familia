import { useState } from "react";
import { Home, Eye, EyeOff } from "lucide-react";
import { updatePassword } from "@/services/authService";
import { Card } from "@/components/ui/Card";

export function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await updatePassword(password);
      setDone(true);
    } catch (err: any) {
      setError(err.message ?? "Algo deu errado. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-sage-50 to-slate-50 dark:from-slate-900 dark:to-slate-900 p-4">
      <Card className="w-full max-w-sm p-8 shadow-xl">
        <div className="flex flex-col items-center mb-6">
          <div className="h-12 w-12 rounded-xl2 bg-sage-500 flex items-center justify-center mb-3 shadow-sm">
            <Home className="h-6 w-6 text-white" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">Redefinir senha</h1>
          <p className="text-sm text-slate-400 mt-1 text-center">Escolha uma nova senha para sua conta</p>
        </div>

        {done ? (
          <p className="text-sm text-center text-sage-600">
            Senha atualizada! Você já pode fechar esta aba e entrar com a nova senha.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Nova senha</label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 px-4 py-2.5 pr-11 text-sm outline-none focus:ring-2 focus:ring-sage-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-sm text-danger-500">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-sage-500 hover:bg-sage-600 disabled:opacity-60 text-white font-medium py-2.5 text-sm shadow-sm"
            >
              {loading ? "Aguarde..." : "Salvar nova senha"}
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}
