import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Radar,
  HeartPulse,
  Plane,
  Wallet,
  FolderLock,
  CalendarClock,
  Briefcase,
  ChevronRight,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { useAppStore } from "@/stores/useAppStore";
import * as calendarService from "@/services/calendarService";
import * as healthService from "@/services/healthService";
import * as tripsService from "@/services/tripsService";
import * as financeService from "@/services/financeService";
import * as documentsService from "@/services/documentsService";
import { cn } from "@/lib/utils";
import { format, isPast, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

type TimelineKind = "agenda" | "trabalho" | "saude" | "viagem" | "financas";

interface TimelineItem {
  id: string;
  kind: TimelineKind;
  title: string;
  subtitle: string;
  date: string | null;
  profileId: string | null;
  overdue: boolean;
}

const KIND_META: Record<TimelineKind, { label: string; icon: typeof Radar; color: string }> = {
  agenda: { label: "Agenda", icon: CalendarClock, color: "bg-sky-50 text-sky-600 dark:bg-sky-600/20 dark:text-sky-400" },
  trabalho: { label: "Trabalho", icon: Briefcase, color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-600/20 dark:text-indigo-400" },
  saude: { label: "Saúde", icon: HeartPulse, color: "bg-danger-50 text-danger-500 dark:bg-danger-600/20 dark:text-danger-400" },
  viagem: { label: "Viagem", icon: Plane, color: "bg-amber-50 text-amber-600 dark:bg-amber-600/20 dark:text-amber-400" },
  financas: { label: "Finanças", icon: Wallet, color: "bg-sage-50 text-sage-600 dark:bg-sage-600/20 dark:text-sage-400" },
};

const WORK_KEYWORDS = ["trabalho", "reunião", "reuniao", "prazo", "projeto", "escritório", "escritorio"];

export function CRMPage() {
  const { familyId, members, setActiveModule, setSelectedMemberId } = useAppStore();
  const [events, setEvents] = useState<calendarService.CalendarEvent[]>([]);
  const [exams, setExams] = useState<healthService.MedicalExam[]>([]);
  const [trips, setTrips] = useState<tripsService.Trip[]>([]);
  const [transactions, setTransactions] = useState<financeService.Transaction[]>([]);
  const [documents, setDocuments] = useState<documentsService.HouseDocument[]>([]);
  const [filterMemberId, setFilterMemberId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!familyId) return;
    setLoading(true);
    Promise.all([
      calendarService.fetchEvents(familyId),
      healthService.fetchExams(familyId),
      tripsService.fetchTrips(familyId, "viagem"),
      financeService.fetchTransactions(familyId),
      documentsService.fetchDocuments(familyId),
    ])
      .then(([ev, ex, tr, tx, docs]) => {
        setEvents(ev);
        setExams(ex);
        setTrips(tr);
        setTransactions(tx);
        setDocuments(docs);
      })
      .finally(() => setLoading(false));
  }, [familyId]);

  const memberName = (id: string | null) => members.find((m) => m.id === id)?.fullName ?? "Toda a família";

  const timeline: TimelineItem[] = useMemo(() => {
    const items: TimelineItem[] = [];

    for (const ev of events) {
      if (ev.isDone) continue;
      const isWork = WORK_KEYWORDS.some((w) => ev.title.toLowerCase().includes(w));
      items.push({
        id: `ev-${ev.id}`,
        kind: isWork ? "trabalho" : "agenda",
        title: ev.title,
        subtitle: isWork ? "Compromisso de trabalho" : ev.eventType === "tarefa" ? "Tarefa" : "Compromisso",
        date: ev.startsAt,
        profileId: ev.assignedTo,
        overdue: ev.startsAt ? isPast(parseISO(ev.startsAt)) : false,
      });
    }

    for (const ex of exams) {
      if (ex.status === "concluido" || ex.status === "realizado") continue;
      items.push({
        id: `ex-${ex.id}`,
        kind: "saude",
        title: ex.examName,
        subtitle: ex.status === "aguardando_resultado" ? "Aguardando resultado" : "Consulta/exame agendado",
        date: ex.scheduledAt,
        profileId: ex.profileId,
        overdue: ex.scheduledAt ? isPast(parseISO(ex.scheduledAt)) : false,
      });
    }

    for (const tr of trips) {
      if (!tr.startDate || tr.status === "concluida" || tr.status === "concluída") continue;
      items.push({
        id: `tr-${tr.id}`,
        kind: "viagem",
        title: tr.title,
        subtitle: tr.destination ?? "Viagem planejada",
        date: tr.startDate,
        profileId: null,
        overdue: isPast(parseISO(tr.startDate)),
      });
    }

    for (const tx of transactions) {
      if (tx.isPaid || !tx.dueDate) continue;
      items.push({
        id: `tx-${tx.id}`,
        kind: "financas",
        title: tx.description,
        subtitle: `R$ ${tx.amount.toFixed(2)} · ${tx.category ?? "Conta"}`,
        date: tx.dueDate,
        profileId: null,
        overdue: isPast(parseISO(tx.dueDate)),
      });
    }

    return items
      .filter((i) => !filterMemberId || i.profileId === filterMemberId)
      .sort((a, b) => {
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date.localeCompare(b.date);
      });
  }, [events, exams, trips, transactions, filterMemberId]);

  const pendingDocs = documents.length;
  const pendingExams = exams.filter((e) => e.status !== "concluido" && e.status !== "realizado").length;
  const plannedTrips = trips.filter((t) => t.status !== "concluida" && t.status !== "concluída").length;
  const pendingBills = transactions.filter((t) => !t.isPaid).length;

  function goTo(moduleKey: Parameters<typeof setActiveModule>[0], memberId?: string | null) {
    if (memberId) setSelectedMemberId(memberId);
    setActiveModule(moduleKey);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="p-4 md:p-8 max-w-4xl mx-auto space-y-6 pb-24 md:pb-8"
    >
      <div className="flex items-center gap-2">
        <Radar className="h-6 w-6 text-sage-500" />
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">CRM da família</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            Tudo que está pendente — saúde, trabalho, viagens, finanças e agenda — num só lugar.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => goTo("saude")}>
          <HeartPulse className="h-4 w-4 text-danger-500 mb-1.5" />
          <p className="text-2xl font-semibold text-slate-900 dark:text-white">{pendingExams}</p>
          <p className="text-xs text-slate-400">Consultas/exames</p>
        </Card>
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => goTo("viagens")}>
          <Plane className="h-4 w-4 text-amber-500 mb-1.5" />
          <p className="text-2xl font-semibold text-slate-900 dark:text-white">{plannedTrips}</p>
          <p className="text-xs text-slate-400">Viagens planejadas</p>
        </Card>
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => goTo("financas")}>
          <Wallet className="h-4 w-4 text-sage-500 mb-1.5" />
          <p className="text-2xl font-semibold text-slate-900 dark:text-white">{pendingBills}</p>
          <p className="text-xs text-slate-400">Contas a vencer</p>
        </Card>
        <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => goTo("documentos")}>
          <FolderLock className="h-4 w-4 text-slate-500 mb-1.5" />
          <p className="text-2xl font-semibold text-slate-900 dark:text-white">{pendingDocs}</p>
          <p className="text-xs text-slate-400">Documentos guardados</p>
        </Card>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin pb-1">
        <button
          onClick={() => setFilterMemberId(null)}
          className={cn(
            "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border",
            !filterMemberId
              ? "bg-sage-500 text-white border-sage-500"
              : "border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400"
          )}
        >
          Toda a família
        </button>
        {members.map((m) => (
          <button
            key={m.id}
            onClick={() => setFilterMemberId(m.id)}
            className={cn(
              "shrink-0 inline-flex items-center gap-1.5 rounded-full pl-1 pr-3 py-1 text-xs font-medium border",
              filterMemberId === m.id
                ? "bg-sage-500 text-white border-sage-500"
                : "border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400"
            )}
          >
            <Avatar name={m.fullName} src={m.avatarUrl} size="sm" />
            {m.fullName}
          </button>
        ))}
      </div>

      <Card className="divide-y divide-slate-50 dark:divide-slate-700/50 overflow-hidden">
        {loading ? (
          <p className="text-sm text-slate-400 text-center py-10">Carregando...</p>
        ) : timeline.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-10">Nada pendente por aqui. 🎉</p>
        ) : (
          timeline.map((item) => {
            const meta = KIND_META[item.kind];
            const Icon = meta.icon;
            return (
              <button
                key={item.id}
                onClick={() =>
                  goTo(
                    item.kind === "saude"
                      ? "saude"
                      : item.kind === "viagem"
                      ? "viagens"
                      : item.kind === "financas"
                      ? "financas"
                      : "calendario",
                    item.profileId
                  )
                }
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center shrink-0", meta.color)}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{item.title}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {meta.label} · {item.subtitle}
                    {item.profileId && ` · ${memberName(item.profileId)}`}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {item.date && (
                    <p className={cn("text-xs font-medium", item.overdue ? "text-danger-500" : "text-slate-400")}>
                      {format(parseISO(item.date), "d MMM", { locale: ptBR })}
                    </p>
                  )}
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 ml-auto mt-0.5" />
                </div>
              </button>
            );
          })
        )}
      </Card>
    </motion.div>
  );
}
