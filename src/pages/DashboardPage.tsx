import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Crown, Users, ChevronRight, Plus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { TextField, SelectField, PrimaryButton } from "@/components/ui/Field";
import { useAppStore } from "@/stores/useAppStore";
import { toastSuccess, toastError } from "@/stores/useToastStore";
import * as familyService from "@/services/familyService";
import type { ProfileDetails } from "@/services/familyService";
import { cn } from "@/lib/utils";

const RELATIONSHIP_OPTIONS = ["Pai", "Mãe", "Filho", "Filha", "Avô", "Avó", "Cônjuge", "Tio", "Tia", "Outro"];

function AddMemberModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const familyId = useAppStore((s) => s.familyId);
  const [fullName, setFullName] = useState("");
  const [relationship, setRelationship] = useState(RELATIONSHIP_OPTIONS[0]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) {
      setFullName("");
      setRelationship(RELATIONSHIP_OPTIONS[0]);
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!familyId || !fullName.trim()) return;
    setCreating(true);
    try {
      await familyService.addFamilyMemberProfile(familyId, fullName.trim(), relationship);
      toastSuccess("Membro adicionado!");
      onCreated();
      onClose();
    } catch (err: any) {
      toastError(err.message ?? "Não foi possível cadastrar o membro.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Adicionar membro da família">
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="Nome completo" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <SelectField label="Parentesco" value={relationship} onChange={(e) => setRelationship(e.target.value)}>
          {RELATIONSHIP_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </SelectField>
        <p className="text-xs text-slate-400">
          Todos os membros usam o mesmo login da família. Isso aqui só adiciona o perfil da pessoa.
        </p>
        <PrimaryButton type="submit" disabled={creating}>
          {creating ? "Adicionando..." : "Adicionar membro"}
        </PrimaryButton>
      </form>
    </Modal>
  );
}

function MemberEditModal({
  profileId,
  fullName,
  open,
  onClose,
  onSaved,
}: {
  profileId: string;
  fullName: string;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const familyId = useAppStore((s) => s.familyId);
  const [details, setDetails] = useState<ProfileDetails | null>(null);
  const [fullNameField, setFullNameField] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [canViewFinances, setCanViewFinances] = useState(true);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!familyId) return;
    const data = await familyService.fetchProfileDetails(familyId, profileId);
    setDetails(data);
    setFullNameField(data?.fullName ?? fullName);
    setDisplayName(data?.displayName ?? "");
    setBirthDate(data?.birthDate ?? "");
    setPhone(data?.phone ?? "");
    setRelationship(data?.relationship ?? "");
    setCanViewFinances(data?.canViewFinances ?? true);
  }, [familyId, profileId, fullName]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!familyId) return;
    setLoading(true);
    try {
      await familyService.updateProfileDetails(familyId, profileId, {
        fullName: fullNameField,
        displayName,
        birthDate,
        phone,
        relationship,
        canViewFinances,
      });
      toastSuccess("Dados atualizados!");
      onSaved();
      onClose();
    } catch {
      toastError("Não foi possível salvar os dados.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Manutenção de ${fullName}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="Nome completo" required value={fullNameField} onChange={(e) => setFullNameField(e.target.value)} />
        <SelectField label="Grau de parentesco" value={relationship} onChange={(e) => setRelationship(e.target.value)}>
          <option value="">Selecione...</option>
          {RELATIONSHIP_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </SelectField>
        <TextField label="Nome de exibição" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        <TextField label="Data de nascimento" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
        <TextField label="Telefone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        {details?.role !== "owner" && (
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={canViewFinances} onChange={(e) => setCanViewFinances(e.target.checked)} />
            Pode ver detalhes financeiros da família
          </label>
        )}
        <PrimaryButton type="submit" disabled={loading}>
          {loading ? "Salvando..." : "Salvar"}
        </PrimaryButton>
      </form>
    </Modal>
  );
}

export function DashboardPage() {
  const { members, familyId, currentUserId, setFamilyContext } = useAppStore();
  const [selected, setSelected] = useState<{ id: string; fullName: string } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const isOwner = members.find((m) => m.id === currentUserId)?.role === "owner";

  async function refreshMembers() {
    if (!familyId || !currentUserId) return;
    const result = await familyService.fetchMyFamily(currentUserId);
    if (result) setFamilyContext(result.familyId, currentUserId, result.members);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="p-4 max-w-4xl mx-auto space-y-6 pb-24"
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">Olá, família! 👋</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Selecione um membro para ver e atualizar os dados dele.
          </p>
        </div>
        {isOwner && (
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sage-500 hover:bg-sage-600 text-white text-sm font-medium px-4 py-2.5 shrink-0"
          >
            <Plus className="h-4 w-4" />
            Adicionar membro
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {members.map((m) => (
          <Card
            key={m.id}
            onClick={() => setSelected({ id: m.id, fullName: m.fullName })}
            className="p-5 cursor-pointer hover:shadow-md transition-shadow flex items-center gap-4"
          >
            <Avatar name={m.fullName} src={m.avatarUrl} size="lg" />
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-slate-900 dark:text-white truncate">{m.fullName}</h3>
              <p
                className={cn(
                  "text-xs mt-0.5 inline-flex items-center gap-1",
                  m.role === "owner" ? "text-amber-600" : "text-slate-400"
                )}
              >
                {m.role === "owner" ? <Crown className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                {m.relationship || (m.role === "owner" ? "Responsável" : "Membro da família")}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-300 shrink-0" />
          </Card>
        ))}
        {members.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-10 col-span-full">Nenhum membro na família ainda.</p>
        )}
      </div>

      <AddMemberModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={refreshMembers}
      />

      {selected && (
        <MemberEditModal
          profileId={selected.id}
          fullName={selected.fullName}
          open={!!selected}
          onClose={() => setSelected(null)}
          onSaved={async () => {
            await refreshMembers();
            setSelected(null);
          }}
        />
      )}
    </motion.div>
  );
}
