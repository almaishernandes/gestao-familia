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

  const { data: isAdminRow } = await db
    .from("platform_admins")
    .select("profile_id")
    .eq("profile_id", callerId)
    .maybeSingle();
  if (!isAdminRow) {
    res.status(403).json({ error: "Apenas o suporte pode cadastrar famílias." });
    return;
  }

  const { name, fullName, email, password } = req.body ?? {};
  if (!name || !fullName || !email || !password) {
    res.status(400).json({ error: "name, fullName, email e password são obrigatórios." });
    return;
  }

  const { data: family, error: familyError } = await db
    .from("families")
    .insert({ name })
    .select("id")
    .single();
  if (familyError || !family) {
    res.status(500).json({ error: familyError?.message ?? "Não foi possível criar a família." });
    return;
  }

  const { data: created, error: createError } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createError || !created?.user) {
    await db.from("families").delete().eq("id", family.id);
    res.status(400).json({ error: createError?.message ?? "Não foi possível criar o login da família." });
    return;
  }

  const ownerId = created.user.id;

  const { error: profileError } = await db
    .from("profiles")
    .upsert({ id: ownerId, full_name: fullName }, { onConflict: "id" });
  if (profileError) {
    res.status(500).json({ error: profileError.message });
    return;
  }

  const { error: memberError } = await db
    .from("family_members")
    .insert({ family_id: family.id, profile_id: ownerId, role: "owner" });
  if (memberError) {
    res.status(500).json({ error: memberError.message });
    return;
  }

  res.status(200).json({ familyId: family.id, email, password });
}
