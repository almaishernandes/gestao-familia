import { Home } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { signOut } from "@/services/authService";

export function OnboardingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
      <Card className="w-full max-w-sm p-8 text-center">
        <div className="flex flex-col items-center mb-6">
          <div className="h-12 w-12 rounded-xl2 bg-sage-500 flex items-center justify-center mb-3">
            <Home className="h-6 w-6 text-white" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">Quase lá!</h1>
          <p className="text-sm text-slate-400 mt-2">
            Seu login existe, mas ainda não foi vinculado a nenhuma família. Fale com o suporte do Agenda Família
            para liberar seu acesso.
          </p>
        </div>
        <button onClick={() => signOut()} className="text-sm text-sage-600 font-medium">
          Sair
        </button>
      </Card>
    </div>
  );
}
