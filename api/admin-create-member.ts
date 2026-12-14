import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL as string;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string;

function admin() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const authHeader = req.headers.authorization as string | undefined;
  const token = authHeader?.replace("Bearer ", "");
  if (!token) {
    res.status(401).json({ error: "Faltou autenticação." });
    return;
  }

  const db = admin();

  const { data: userData, error: userError } = await db.auth.getUser(token);
  if (userError || !userData?.user) {
    res.status(401).json({ error: "Sessão inválida." });
    return;
  }
  const callerId = userData.user.id;

  const { familyId, fullName, email, relationship } = req.body ?? {};
  if (!familyId || !fullName || !email) {
    res.status(400).json({ error: "familyId, fullName e email são obrigatórios." });
    return;
  }

  const { data: isAdminRow } = await db
    .from("platform_admins")
    .select("profile_id")
    .eq("profile_id", callerId)
    .maybeSingle();

  const { data: ownerRow } = await db
    .from("family_members")
    .select("profile_id")
    .eq("family_id", familyId)
    .eq("profile_id", callerId)
    .eq("role", "owner")
    .maybeSingle();

  if (!isAdminRow && !ownerRow) {
    res.status(403).json({ error: "Só o suporte ou o responsável pela família pode cadastrar membros." });
    return;
  }

  const { count, error: countError } = await db
    .from("family_members")
    .select("id", { count: "exact", head: true })
    .eq("family_id", familyId);
  if (countError) {
    res.status(500).json({ error: countError.message });
    return;
  }

  const seq = (count ?? 0) + 1;
  const password = `Eu${String(seq).padStart(2, "0")}`;

  const { data: created, error: createError } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createError || !created?.user) {
    res.status(400).json({ error: createError?.message ?? "Não foi possível criar o login." });
    return;
  }

  const newUserId = created.user.id;

  const { error: profileError } = await db
    .from("profiles")
    .upsert({ id: newUserId, full_name: fullName }, { onConflict: "id" });
  if (profileError) {
    res.status(500).json({ error: profileError.message });
    return;
  }

  const role = seq === 1 ? "owner" : "adult";
  const { error: memberError } = await db
    .from("family_members")
    .insert({ family_id: familyId, profile_id: newUserId, role, relationship: relationship || null });
  if (memberError) {
    res.status(500).json({ error: memberError.message });
    return;
  }

  res.status(200).json({ email, password });
}
