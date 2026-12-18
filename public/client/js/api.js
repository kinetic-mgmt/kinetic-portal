// Supabase query wrappers — one place for all data fetches.
// Returns plain objects, not Supabase response wrappers.

window.KineticAPI = (function () {
  // Local date as "YYYY-MM-DD" — not UTC. Prevents off-by-one date filtering
  // near midnight in west-of-UTC timezones.
  const today = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  };

  async function getProfile() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
    return data;
  }

  // ---- Clients --------------------------------------------------------
  async function getClients() {
    const { data, error } = await sb
      .from("clients")
      .select("id, name, company, type, status, email, phone, niche, commission_rate, retainer, last_contact_at, follow_days, created_at")
      .order("name");
    if (error) throw error;
    return data || [];
  }

  async function getClient(id) {
    const { data, error } = await sb.from("clients").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async function getClientCount() {
    const { count } = await sb.from("clients").select("id", { count: "exact", head: true });
    return count || 0;
  }

  // ---- Projects -------------------------------------------------------
  async function getProjects() {
    const { data, error } = await sb
      .from("projects")
      .select("id, name, category, status, priority, progress, deadline, description, client_id, clients(name), created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function getActiveProjectCount() {
    const { count } = await sb
      .from("projects")
      .select("id", { count: "exact", head: true })
      .not("status", "in", "(Complete,On Hold)");
    return count || 0;
  }

  // ---- Tasks ----------------------------------------------------------
  async function getTasks(filters = {}) {
    let q = sb
      .from("tasks")
      .select("id, title, type, priority, status, due_date, notes, done_at, client_id, project_id, clients(name), projects(name), created_at")
      .order("status", { ascending: true })
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (filters.status) q = q.eq("status", filters.status);
    if (filters.type) q = q.eq("type", filters.type);
    if (filters.priority) q = q.eq("priority", filters.priority);
    if (filters.clientId) q = q.eq("client_id", filters.clientId);
    if (filters.projectId) q = q.eq("project_id", filters.projectId);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  async function getOverdueTasks() {
    const { data, error } = await sb
      .from("tasks")
      .select("id, title, priority, due_date, clients(name)")
      .eq("status", "open")
      .lt("due_date", today())
      .order("due_date", { ascending: true })
      .limit(20);
    if (error) throw error;
    return data || [];
  }

  async function getTasksDueToday() {
    const { data, error } = await sb
      .from("tasks")
      .select("id, title, priority, due_date, clients(name)")
      .eq("status", "open")
      .eq("due_date", today())
      .order("priority", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function getTaskCounts() {
    const t = today();
    const open = await sb.from("tasks").select("id", { count: "exact", head: true }).eq("status", "open");
    const overdue = await sb.from("tasks").select("id", { count: "exact", head: true }).eq("status", "open").lt("due_date", t);
    const today_ = await sb.from("tasks").select("id", { count: "exact", head: true }).eq("status", "open").eq("due_date", t);
    return { open: open.count || 0, overdue: overdue.count || 0, today: today_.count || 0 };
  }

  async function toggleTaskDone(id, done) {
    const patch = done
      ? { status: "done", done_at: new Date().toISOString() }
      : { status: "open", done_at: null };
    const { error } = await sb.from("tasks").update(patch).eq("id", id);
    if (error) throw error;
  }

  // ---- Invoices -------------------------------------------------------
  async function getOutstandingInvoiceTotal() {
    const { data, error } = await sb.from("invoices").select("amount").eq("status", "unpaid");
    if (error) throw error;
    return (data || []).reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }

  // ---- Contracts ------------------------------------------------------
  async function getUnsignedContractCount() {
    const { count } = await sb
      .from("contracts")
      .select("id", { count: "exact", head: true })
      .in("status", ["Draft", "Sent", "Client Signed"]);
    return count || 0;
  }

  // ---- Sales handoffs (deals a rep handed to Craig) ------------------
  async function getHandoffs() {
    const { data, error } = await sb
      .from("sales_deals")
      .select("*")
      .in("stage", ["With Craig", "Proposal"])
      .order("closing_call_at", { ascending: true, nullsFirst: false });
    if (error) throw error;
    const deals = data || [];
    const ids = [...new Set(deals.map((d) => d.owner_id).filter(Boolean))];
    const names = {};
    if (ids.length) {
      const { data: ps } = await sb.from("profiles").select("id, name, email").in("id", ids);
      (ps || []).forEach((p) => { names[p.id] = p.name || p.email; });
    }
    return deals.map((d) => ({ ...d, rep_name: names[d.owner_id] || "A rep" }));
  }

  // Update a deal, log it on the deal's history, and tell the rep.
  async function updateSalesDeal(id, patch, { note, notifyTitle, notifyBody } = {}) {
    const { data, error } = await sb.from("sales_deals").update(patch).eq("id", id).select().single();
    if (error) throw error;
    if (note) {
      await sb.from("sales_activities").insert({ kind: "note", outcome: "note", notes: note, deal_id: id, lead_bank_id: data.lead_bank_id ?? null });
    }
    if (notifyTitle && data.owner_id) {
      await sb.from("notifications").insert({ user_id: data.owner_id, title: notifyTitle, body: notifyBody || null, kind: "sales", link: "/sales" });
    }
    return data;
  }

  // ---- Detail fetchers (used by detail panels) -----------------------
  async function getClientDetail(id) {
    const [client, projects, invoices, contracts, tasks, messages] = await Promise.all([
      sb.from("clients").select("*").eq("id", id).maybeSingle(),
      sb.from("projects").select("id, name, status, priority, progress, deadline, created_at").eq("client_id", id).order("created_at", { ascending: false }),
      sb.from("invoices").select("id, title, amount, status, due_date, created_at").eq("client_id", id).order("created_at", { ascending: false }),
      sb.from("contracts").select("id, title, status, client_signed_at, craig_signed_at, created_at").eq("client_id", id).order("created_at", { ascending: false }),
      sb.from("tasks").select("id, title, type, priority, status, due_date").eq("client_id", id).order("status").order("due_date", { nullsFirst: false }),
      sb.from("messages").select("id, sender, text, read_at, created_at").eq("client_id", id).order("created_at", { ascending: false }).limit(30),
    ]);
    if (client.error) throw client.error;
    return {
      client: client.data,
      projects: projects.data || [],
      invoices: invoices.data || [],
      contracts: contracts.data || [],
      tasks: tasks.data || [],
      messages: messages.data || [],
    };
  }

  async function getProjectDetail(id) {
    const [project, tasks, messages] = await Promise.all([
      sb.from("projects").select("*, clients(id, name, email)").eq("id", id).maybeSingle(),
      sb.from("tasks").select("id, title, type, priority, status, due_date").eq("project_id", id).order("status").order("due_date", { nullsFirst: false }),
      sb.from("messages").select("id, sender, text, created_at").eq("project_id", id).order("created_at", { ascending: false }).limit(20),
    ]);
    if (project.error) throw project.error;
    return {
      project: project.data,
      tasks: tasks.data || [],
      messages: messages.data || [],
    };
  }

  // ---- Mutations -----------------------------------------------------
  async function createTask(payload) {
    const { data, error } = await sb.from("tasks").insert(payload).select().single();
    if (error) throw error;
    return data;
  }
  async function updateTask(id, patch) {
    const { data, error } = await sb.from("tasks").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteTask(id) {
    const { error } = await sb.from("tasks").delete().eq("id", id);
    if (error) throw error;
  }

  async function createClient(payload) {
    const { data, error } = await sb.from("clients").insert(payload).select().single();
    if (error) throw error;
    return data;
  }
  async function updateClient(id, patch) {
    const { data, error } = await sb.from("clients").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  async function createProject(payload) {
    const { data, error } = await sb.from("projects").insert(payload).select().single();
    if (error) throw error;
    return data;
  }
  async function updateProject(id, patch) {
    const { data, error } = await sb.from("projects").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteProject(id) {
    const { error } = await sb.from("projects").delete().eq("id", id);
    if (error) throw error;
  }

  async function deleteClient(id) {
    const { error } = await sb.from("clients").delete().eq("id", id);
    if (error) throw error;
  }

  // ---- Pipeline ------------------------------------------------------
  // Returns clients grouped by status, ordered for pipeline display.
  async function getPipelineByStage() {
    const stages = ["Lead", "Prospect", "Pitching", "Negotiating", "Signed"];
    const { data, error } = await sb
      .from("clients")
      .select("id, name, company, status, type, niche, email, instagram, retainer, commission_rate, next_action, last_contact_at, created_at")
      .in("status", stages)
      .order("name");
    if (error) throw error;
    const grouped = stages.reduce((acc, s) => { acc[s] = []; return acc; }, {});
    for (const c of data || []) {
      if (grouped[c.status]) grouped[c.status].push(c);
    }
    return { stages, grouped };
  }

  async function updateClientStage(id, status) {
    const { data, error } = await sb.from("clients").update({ status }).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  // ---- Bookings (brand deals) ---------------------------------------
  async function getBookings(filters = {}) {
    let q = sb
      .from("bookings")
      .select("id, brand, type, status, value, comm_rate, commission, close_date, notes, client_id, clients(name), created_at")
      .order("close_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (filters.status) q = q.eq("status", filters.status);
    if (filters.clientId) q = q.eq("client_id", filters.clientId);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  async function getBookingStats() {
    const all = await getBookings();
    const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10);
    const pipelineValue = all.filter(b => !["Closed Won", "Closed Lost"].includes(b.status))
      .reduce((s, b) => s + Number(b.value || 0), 0);
    const closedWonYTD = all.filter(b => b.status === "Closed Won" && b.close_date && b.close_date >= yearStart)
      .reduce((s, b) => s + Number(b.value || 0), 0);
    const commissionYTD = all.filter(b => b.status === "Closed Won" && b.close_date && b.close_date >= yearStart)
      .reduce((s, b) => s + Number(b.commission || 0), 0);
    return {
      total: all.length,
      pipelineValue,
      closedWonYTD,
      commissionYTD,
    };
  }

  async function createBooking(payload) {
    const { data, error } = await sb.from("bookings").insert(payload).select().single();
    if (error) throw error;
    return data;
  }
  async function updateBooking(id, patch) {
    const { data, error } = await sb.from("bookings").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteBooking(id) {
    const { error } = await sb.from("bookings").delete().eq("id", id);
    if (error) throw error;
  }

  // ---- App settings (singleton row) ---------------------------------
  async function getSettings() {
    const { data, error } = await sb.from("app_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  }
  async function updateSettings(patch) {
    const { data, error } = await sb.from("app_settings").update(patch).eq("id", 1).select().single();
    if (error) throw error;
    return data;
  }

  // Parse "YYYY-MM-DD" as a LOCAL date so it doesn't shift to the previous day
  function parseLocalDate(d) {
    if (!d) return null;
    if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      const [y, mo, day] = d.split("-").map(Number);
      return new Date(y, mo - 1, day);
    }
    const date = new Date(d);
    return isNaN(date) ? null : date;
  }

  // ---- Reports / analytics ------------------------------------------
  // Returns a single object with everything the Reports view needs.
  // Computed client-side from raw rows — no aggregation views needed.
  async function getReports() {
    // Pull everything we need in parallel
    const [txRes, invRes, clientsRes, projRes, tasksRes] = await Promise.all([
      sb.from("transactions").select("type, amount, date, category"),
      sb.from("invoices").select("id, amount, status, paid_date, due_date, client_id, created_at, clients(name)"),
      sb.from("clients").select("id, name, status, created_at, retainer, commission_rate"),
      sb.from("projects").select("id, name, status, progress, created_at, updated_at, client_id, clients(name)"),
      sb.from("tasks").select("id, status, done_at, created_at, priority"),
    ]);
    const tx = txRes.data || [];
    const invoices = invRes.data || [];
    const clients = clientsRes.data || [];
    const projects = projRes.data || [];
    const tasks = tasksRes.data || [];

    // ---- Revenue -----------------------------------------------------
    // Use transactions.type='income' as source of truth. Last 12 months.
    const now = new Date();
    const monthsBack = 12;
    const monthBuckets = [];
    for (let i = monthsBack - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthBuckets.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        label: d.toLocaleString(undefined, { month: "short" }),
        year: d.getFullYear(),
        month: d.getMonth(),
        total: 0,
      });
    }
    const bucketByKey = Object.fromEntries(monthBuckets.map(b => [b.key, b]));
    let ytdRevenue = 0;
    let allTimeRevenue = 0;
    const thisYear = now.getFullYear();
    for (const t of tx) {
      if (t.type !== "income") continue;
      const amt = Number(t.amount || 0);
      if (!t.date) continue;
      const d = parseLocalDate(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (bucketByKey[key]) bucketByKey[key].total += amt;
      if (d.getFullYear() === thisYear) ytdRevenue += amt;
      allTimeRevenue += amt;
    }
    const biggestMonth = monthBuckets.slice().sort((a, b) => b.total - a.total)[0];
    const avgMonthly = monthBuckets.reduce((s, b) => s + b.total, 0) / monthsBack;

    const outstandingTotal = invoices
      .filter(i => i.status === "unpaid")
      .reduce((s, i) => s + Number(i.amount || 0), 0);

    // ---- Pipeline ----------------------------------------------------
    const stages = ["Lead", "Prospect", "Pitching", "Negotiating", "Signed"];
    const pipelineByStage = stages.map(stage => {
      const inStage = clients.filter(c => c.status === stage);
      const stageValue = inStage.reduce((s, c) => s + Number(c.retainer || 0), 0);
      return { stage, count: inStage.length, value: stageValue };
    });
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const newLeadsThisMonth = clients.filter(c =>
      c.status === "Lead" && c.created_at && new Date(c.created_at) >= startOfMonth
    ).length;
    const totalSigned = clients.filter(c => c.status === "Signed").length;
    const conversionRate = clients.length === 0 ? 0
      : Math.round((totalSigned / clients.length) * 100);

    // ---- Activity ----------------------------------------------------
    const startOfMonthIso = startOfMonth.toISOString();
    const tasksDoneThisMonth = tasks.filter(t =>
      t.status === "done" && t.done_at && t.done_at >= startOfMonthIso
    ).length;
    const tasksOpen = tasks.filter(t => t.status === "open").length;

    const activeProjectsCount = projects.filter(p =>
      p.status !== "Complete" && p.status !== "On Hold"
    ).length;
    const completedProjects = projects.filter(p => p.status === "Complete");
    let avgDaysToComplete = null;
    if (completedProjects.length) {
      const totalDays = completedProjects.reduce((s, p) => {
        if (!p.created_at || !p.updated_at) return s;
        const days = (new Date(p.updated_at) - new Date(p.created_at)) / 86400000;
        return s + days;
      }, 0);
      avgDaysToComplete = Math.round(totalDays / completedProjects.length);
    }

    // ---- Top clients -------------------------------------------------
    const paidByClient = {};
    const projectsByClient = {};
    for (const i of invoices) {
      if (i.status === "paid" && i.client_id) {
        paidByClient[i.client_id] = paidByClient[i.client_id] || { name: i.clients?.name || "—", total: 0, count: 0 };
        paidByClient[i.client_id].total += Number(i.amount || 0);
        paidByClient[i.client_id].count += 1;
      }
    }
    for (const p of projects) {
      if (p.client_id) {
        projectsByClient[p.client_id] = projectsByClient[p.client_id] || { name: p.clients?.name || "—", count: 0 };
        projectsByClient[p.client_id].count += 1;
      }
    }
    const topByRevenue = Object.entries(paidByClient)
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
    const topByProjects = Object.entries(projectsByClient)
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const recentlySigned = clients
      .filter(c => c.status === "Signed")
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
      .slice(0, 5);

    return {
      revenue: {
        months: monthBuckets,
        ytd: ytdRevenue,
        allTime: allTimeRevenue,
        biggestMonth,
        avgMonthly,
        outstanding: outstandingTotal,
      },
      pipeline: {
        stages: pipelineByStage,
        newLeadsThisMonth,
        totalSigned,
        totalClients: clients.length,
        conversionRate,
      },
      activity: {
        tasksDoneThisMonth,
        tasksOpen,
        activeProjects: activeProjectsCount,
        completedProjects: completedProjects.length,
        avgDaysToComplete,
      },
      topClients: {
        byRevenue: topByRevenue,
        byProjects: topByProjects,
        recentlySigned,
      },
    };
  }

  // ---- Workflows ----------------------------------------------------
  async function listWorkflows(filter = {}) {
    let q = sb
      .from("workflows")
      .select("id, name, description, category, trigger_type, trigger_config, is_template, active, created_at")
      .order("category")
      .order("name");
    if (filter.template === true) q = q.eq("is_template", true);
    if (filter.template === false) q = q.eq("is_template", false);
    if (filter.category) q = q.eq("category", filter.category);
    if (filter.active != null) q = q.eq("active", filter.active);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  async function getWorkflow(id) {
    const { data, error } = await sb
      .from("workflows")
      .select("*, workflow_steps(*)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    if (data?.workflow_steps) data.workflow_steps.sort((a, b) => a.step_order - b.step_order);
    return data;
  }

  async function createWorkflow(payload) {
    const steps = payload.steps || [];
    const { steps: _omit, ...wfPayload } = payload;
    const { data: wf, error } = await sb.from("workflows").insert(wfPayload).select().single();
    if (error) throw error;
    if (steps.length) {
      const rows = steps.map((s, i) => ({
        workflow_id: wf.id,
        step_order: i + 1,
        delay_days: Number(s.delay_days || 0),
        action_type: s.action_type,
        title: s.title,
        action_config: s.action_config || {},
      }));
      const { error: e2 } = await sb.from("workflow_steps").insert(rows);
      if (e2) throw e2;
    }
    return wf;
  }

  async function updateWorkflow(id, patch) {
    const { data, error } = await sb.from("workflows").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }

  async function deleteWorkflow(id) {
    const { error } = await sb.from("workflows").delete().eq("id", id);
    if (error) throw error;
  }

  async function cloneWorkflow(templateId, overrides = {}) {
    const template = await getWorkflow(templateId);
    if (!template) throw new Error("Template not found");
    const newWf = await createWorkflow({
      name: overrides.name || (template.name + " (copy)"),
      description: overrides.description ?? template.description,
      category: overrides.category || template.category,
      trigger_type: overrides.trigger_type || template.trigger_type,
      trigger_config: overrides.trigger_config || template.trigger_config,
      is_template: false,
      active: overrides.active ?? true,
      steps: (template.workflow_steps || []).map((s) => ({
        delay_days: s.delay_days,
        action_type: s.action_type,
        title: s.title,
        action_config: s.action_config,
      })),
    });
    return newWf;
  }

  // ---- Workflow runs ------------------------------------------------
  async function listWorkflowRuns(filter = {}) {
    let q = sb
      .from("workflow_runs")
      .select(`
        id, status, started_at, next_run_at, current_step_order, completed_at, created_at,
        workflow:workflows(id, name, category),
        client:clients(id, name),
        project:projects(id, name)
      `)
      .order("started_at", { ascending: false });
    if (filter.status) q = q.eq("status", filter.status);
    if (filter.client_id) q = q.eq("client_id", filter.client_id);
    if (filter.workflow_id) q = q.eq("workflow_id", filter.workflow_id);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  async function startWorkflowRun({ workflow_id, client_id, project_id = null }) {
    const wf = await getWorkflow(workflow_id);
    if (!wf) throw new Error("Workflow not found");
    if (!(wf.workflow_steps && wf.workflow_steps.length)) throw new Error("Workflow has no steps");
    const first = wf.workflow_steps[0];
    const nextAt = new Date(Date.now() + (first.delay_days || 0) * 86400000).toISOString();
    const { data: { user } } = await sb.auth.getUser();
    const { data, error } = await sb
      .from("workflow_runs")
      .insert({
        workflow_id, client_id, project_id,
        status: "active",
        started_at: new Date().toISOString(),
        next_run_at: nextAt,
        current_step_order: 0,
        initiated_by: user?.id || null,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async function pauseWorkflowRun(runId) {
    const { data, error } = await sb
      .from("workflow_runs").update({ status: "paused" }).eq("id", runId).select().single();
    if (error) throw error;
    return data;
  }
  async function resumeWorkflowRun(runId) {
    const { data, error } = await sb
      .from("workflow_runs").update({ status: "active" }).eq("id", runId).select().single();
    if (error) throw error;
    return data;
  }
  async function cancelWorkflowRun(runId) {
    const { data, error } = await sb
      .from("workflow_runs").update({ status: "canceled" }).eq("id", runId).select().single();
    if (error) throw error;
    return data;
  }

  async function getRunExecutions(runId) {
    const { data, error } = await sb
      .from("workflow_step_executions")
      .select("id, status, result, error, executed_at, workflow_steps(title, step_order)")
      .eq("run_id", runId)
      .order("executed_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  // ---- AI-assisted workflow generation ------------------------------
  async function aiGenerateWorkflow(brief) {
    const system = `You design step-by-step CRM workflows for Kinetic Management, a talent/influencer management agency. Output strict JSON, no prose, no markdown. Schema:
{
  "name": "string (under 60 chars)",
  "description": "string (one sentence)",
  "category": "sales|onboarding|project|billing|retention|operations|general",
  "trigger_type": "manual|client_stage_change|client_status_change|project_created|project_milestone|project_complete|invoice_sent|invoice_overdue|contract_signed|inactivity|date_anniversary",
  "trigger_config": {},
  "steps": [
    { "delay_days": int, "action_type": "create_task|send_email|send_message|ai_outreach|wait|update_client_stage|update_client_status|set_followup_date|note|mark_complete", "title": "string", "action_config": {} }
  ]
}
Rules:
- 3 to 8 steps.
- delay_days are days from RUN START (cumulative on themselves), not from previous step.
- First step delay_days is usually 0.
- Action titles read like a person's to-do, not a marketing description.
- No emojis.`;
    const text = await aiChat(
      [
        { role: "user", content: `Design a workflow for: ${brief}\n\nReturn ONLY the JSON object.` },
      ],
      { system, model: undefined }
    );
    // Strip code fences
    let clean = String(text || "").trim();
    if (clean.startsWith("```")) clean = clean.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
    try {
      return JSON.parse(clean);
    } catch (e) {
      const m = clean.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
      throw new Error("AI returned unparseable JSON. Try again.");
    }
  }

  // ---- Follow-ups (clients overdue for contact) ---------------------
  async function getFollowupCandidates() {
    const { data, error } = await sb
      .from("followup_candidates")
      .select("*")
      .order("days_since_contact", { ascending: false, nullsFirst: false });
    if (error) throw error;
    return data || [];
  }

  async function logClientContact(clientId, when = null) {
    const stamp = when || new Date().toISOString();
    const { data, error } = await sb
      .from("clients")
      .update({ last_contact_at: stamp })
      .eq("id", clientId)
      .select("id, last_contact_at")
      .single();
    if (error) throw error;
    return data;
  }

  // ---- Team (admin / staff profiles) --------------------------------
  async function listTeam() {
    const { data, error } = await sb
      .from("profiles")
      .select("id, email, name, role, avatar_url, created_at, notify_daily, notify_messages, notify_payments, notify_followups")
      .in("role", ["admin", "staff"])
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function listAllProfiles() {
    const { data, error } = await sb
      .from("profiles")
      .select("id, email, name, role, created_at, client_id")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function updateProfileRole(profileId, role) {
    const { data, error } = await sb
      .from("profiles")
      .update({ role })
      .eq("id", profileId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  // ---- Notification preferences (current user's own profile) --------
  async function getMyNotifPrefs() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const { data, error } = await sb
      .from("profiles")
      .select("notify_daily, notify_messages, notify_payments, notify_followups")
      .eq("id", user.id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async function updateMyNotifPrefs(patch) {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) throw new Error("Not signed in");
    const { data, error } = await sb
      .from("profiles")
      .update(patch)
      .eq("id", user.id)
      .select("notify_daily, notify_messages, notify_payments, notify_followups")
      .single();
    if (error) throw error;
    return data;
  }

  // ---- Finances -----------------------------------------------------
  async function getTransactions(filters = {}) {
    let q = sb
      .from("transactions")
      .select("id, type, amount, description, date, category, invoice_id, created_at")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });
    if (filters.type) q = q.eq("type", filters.type);
    if (filters.fromDate) q = q.gte("date", filters.fromDate);
    if (filters.toDate) q = q.lte("date", filters.toDate);
    if (filters.limit) q = q.limit(filters.limit);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  async function createTransaction(payload) {
    const { data, error } = await sb.from("transactions").insert(payload).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteTransaction(id) {
    const { error } = await sb.from("transactions").delete().eq("id", id);
    if (error) throw error;
  }

  // Compute current bank balance = opening_balance + sum(income) - sum(pay/tax/expense)
  async function getFinanceSnapshot() {
    const settings = await getSettings();
    const opening = Number(settings?.opening_balance || 0);
    const { data: tx, error } = await sb.from("transactions").select("type, amount, date");
    if (error) throw error;
    const all = tx || [];
    let income = 0, pay = 0, tax = 0, expense = 0;
    for (const t of all) {
      const amt = Number(t.amount || 0);
      if (t.type === "income") income += amt;
      else if (t.type === "pay") pay += amt;
      else if (t.type === "tax") tax += amt;
      else if (t.type === "expense") expense += amt;
    }
    const balance = opening + income - pay - tax - expense;
    const payPct = Number(settings?.pay_pct ?? 50);
    const taxPct = Number(settings?.tax_pct ?? 30);
    const opsPct = Number(settings?.ops_pct ?? 20);

    // Envelope accounting: every dollar that comes in (opening balance +
    // income) is allocated across the three buckets by their percentage.
    // A bucket only goes down when money is spent FROM that bucket:
    //   - "pay"     transactions deplete the Your Pay envelope
    //   - "tax"     transactions deplete the Tax Reserve envelope
    //   - "expense" transactions deplete the Operations envelope
    // This is why paying yourself never touches the tax or ops envelopes.
    const allocBase = opening + income;
    return {
      settings,
      opening,
      income,
      pay,
      tax,
      expense,
      balance,
      splits: {
        pay: allocBase * (payPct / 100) - pay,
        tax: allocBase * (taxPct / 100) - tax,
        ops: allocBase * (opsPct / 100) - expense,
      },
      payPct, taxPct, opsPct,
    };
  }

  async function getMonthlyRevenue(months = 6) {
    const start = new Date();
    start.setMonth(start.getMonth() - (months - 1));
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const startISO = start.toISOString().slice(0, 10);
    const { data, error } = await sb
      .from("transactions")
      .select("type, amount, date")
      .eq("type", "income")
      .gte("date", startISO);
    if (error) throw error;
    const buckets = {};
    for (let i = 0; i < months; i++) {
      const d = new Date(start);
      d.setMonth(start.getMonth() + i);
      const key = d.toISOString().slice(0, 7);
      buckets[key] = 0;
    }
    for (const t of data || []) {
      const key = String(t.date).slice(0, 7);
      if (buckets[key] !== undefined) buckets[key] += Number(t.amount || 0);
    }
    return Object.entries(buckets).map(([month, amount]) => ({ month, amount }));
  }

  // ---- Invoices -----------------------------------------------------
  async function getInvoices(filters = {}) {
    let q = sb
      .from("invoices")
      .select("id, number, title, description, amount, status, due_date, paid_date, pay_link, lines, client_id, clients(name, email), created_at")
      .order("status", { ascending: true })
      .order("due_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (filters.status) q = q.eq("status", filters.status);
    if (filters.clientId) q = q.eq("client_id", filters.clientId);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  async function getInvoice(id) {
    const { data, error } = await sb
      .from("invoices")
      .select("*, clients(id, name, email)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async function createInvoice(payload) {
    const { data, error } = await sb.from("invoices").insert(payload).select().single();
    if (error) throw error;
    return data;
  }
  async function updateInvoice(id, patch) {
    const { data, error } = await sb.from("invoices").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteInvoice(id) {
    const { error } = await sb.from("invoices").delete().eq("id", id);
    if (error) throw error;
  }

  // ---- Contracts ----------------------------------------------------
  async function getContracts(filters = {}) {
    let q = sb
      .from("contracts")
      .select("id, title, url, status, client_signed_at, craig_signed_at, client_name, client_id, clients(name, email), created_at")
      .order("created_at", { ascending: false });
    if (filters.status) q = q.eq("status", filters.status);
    if (filters.clientId) q = q.eq("client_id", filters.clientId);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  async function getContract(id) {
    const { data, error } = await sb
      .from("contracts")
      .select("*, clients(id, name, email)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async function createContract(payload) {
    const { data, error } = await sb.from("contracts").insert(payload).select().single();
    if (error) throw error;
    return data;
  }
  async function updateContract(id, patch) {
    const { data, error } = await sb.from("contracts").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return data;
  }
  async function deleteContract(id) {
    const { error } = await sb.from("contracts").delete().eq("id", id);
    if (error) throw error;
  }

  // ===================================================================
  // CLIENT-SIDE queries (used by the client portal, RLS-scoped to the
  // current user's client_id automatically)
  // ===================================================================

  // Resolve the current user → their linked client record (or null).
  // Cached on the module since it rarely changes per session.
  let _myClient = null;
  // A client login can belong to more than one account (Brooke: Bank on Brooke and Off Script).
  // RLS returns only the clients this login belongs to; the active one is remembered per device.
  const ACTIVE_KEY = "kp-active-client";
  let _myAccounts = null;
  async function getMyAccounts(force = false) {
    if (_myAccounts && (!force || _viewAs)) return _myAccounts;
    const profile = await getProfile();
    if (!profile) return [];
    const { data, error } = await sb.from("clients").select("id, name, company").order("created_at", { ascending: true });
    if (error) throw error;
    _myAccounts = (data || []).map((c) => ({
      ...c,
      label: c.company || c.name,
      isShow: /off script/i.test(`${c.name} ${c.company || ""}`),
    }));
    return _myAccounts;
  }
  // Admin "view as a host": the accounts that host will have. Brooke: Bank on Brooke and Off Script.
  // Robin: Off Script only. Staff RLS can read both, so this is display only.
  let _viewAs = null;
  async function useViewAs(host) {
    _viewAs = host;
    const { data, error } = await sb.from("clients").select("id, name, company").or("name.ilike.%off script%,company.ilike.%bank on brooke%");
    if (error) throw error;
    const list = (data || [])
      .filter((c) => host === "brooke" || /off script/i.test(c.name))
      .sort((a, b) => (/bank on brooke/i.test(a.company || "") ? -1 : 1));
    _myAccounts = list.map((c) => ({ ...c, label: c.company || c.name, isShow: /off script/i.test(`${c.name} ${c.company || ""}`) }));
  }
  function setActiveClient(id) {
    localStorage.setItem(ACTIVE_KEY, id);
    _myClient = null;
  }
  async function getMyClient(force = false) {
    if (_myClient && !force) return _myClient;
    const profile = await getProfile();
    const accounts = await getMyAccounts();
    if (!accounts.length) return null;
    const saved = localStorage.getItem(ACTIVE_KEY);
    const pick = accounts.find((a) => a.id === saved) || accounts.find((a) => a.id === profile?.client_id) || accounts[0];
    const { data, error } = await sb.from("clients").select("*").eq("id", pick.id).maybeSingle();
    if (error) throw error;
    _myClient = data ? { ...data, isShow: pick.isShow, label: pick.label } : null;
    return _myClient;
  }

  async function getMyDashboard() {
    // Everything the client portal Overview needs in one shot
    const client = await getMyClient();
    if (!client) return null;
    const [projects, invoices, contracts, unreadCount] = await Promise.all([
      sb.from("projects").select("id, name, status, priority, progress, deadline").eq("client_id", client.id).order("created_at", { ascending: false }),
      sb.from("invoices").select("id, number, title, description, amount, status, due_date, paid_date, pay_link, lines").eq("client_id", client.id).order("due_date", { ascending: false }),
      sb.from("contracts").select("id, title, url, status, client_signed_at, craig_signed_at").eq("client_id", client.id).order("created_at", { ascending: false }),
      sb.from("messages").select("id", { count: "exact", head: true }).eq("client_id", client.id).eq("sender", "admin").is("read_at", null),
    ]);
    return {
      client,
      projects: projects.data || [],
      invoices: invoices.data || [],
      contracts: contracts.data || [],
      unreadCount: unreadCount.count || 0,
    };
  }

  async function getMyMessages() {
    const client = await getMyClient();
    if (!client) return [];
    const { data, error } = await sb
      .from("messages")
      .select("id, sender, author_name, text, project_id, projects(name), read_at, created_at")
      .eq("client_id", client.id)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function sendMyMessage(text, projectId = null) {
    if (_viewAs) throw new Error("You are viewing as a host, so messages are not sent.");
    const client = await getMyClient();
    if (!client) throw new Error("No client linked to your account.");
    const payload = {
      client_id: client.id,
      sender: "client",
      text: text.trim(),
      project_id: projectId || null,
    };
    const { data, error } = await sb.from("messages").insert(payload).select().single();
    if (error) throw error;
    return data;
  }

  async function markMessagesRead() {
    if (_viewAs) return;
    const client = await getMyClient();
    if (!client) return;
    await sb
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("client_id", client.id)
      .eq("sender", "admin")
      .is("read_at", null);
  }

  // Client signs a contract: stores signature data URL + name, advances status.
  async function clientSignContract(id, sigDataUrl, name) {
    // Read current state to decide the new status
    const { data: c, error: ge } = await sb.from("contracts").select("craig_sig, status").eq("id", id).maybeSingle();
    if (ge) throw ge;
    const fullySigned = !!c?.craig_sig;
    const newStatus = fullySigned ? "Fully Signed" : "Client Signed";
    const { data, error } = await sb
      .from("contracts")
      .update({
        client_sig: sigDataUrl,
        client_signed_at: new Date().toISOString(),
        client_name: name,
        status: newStatus,
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  // ---- Device tokens (push notifications) ---------------------------
  async function saveDeviceToken(token, platform = "ios") {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return;
    const { error } = await sb
      .from("device_tokens")
      .upsert(
        { user_id: user.id, token, platform, updated_at: new Date().toISOString() },
        { onConflict: "token" }
      );
    if (error) console.error("[device-token] save failed:", error);
  }

  // ---- Edge Functions (server-side, auth-gated) ---------------------
  async function sendEmail({ to, subject, html, text, from, replyTo, cc, bcc }) {
    // Use fetch directly so we can read the real response body (the supabase
    // SDK's invoke() hides the body behind a generic 'non-2xx' message).
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw new Error("Not signed in");
    const url = `${window.KINETIC_CONFIG.supabaseUrl}/functions/v1/send-email`;
    const r = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        apikey: window.KINETIC_CONFIG.supabaseAnonKey,
      },
      body: JSON.stringify({ to, subject, html, text, from, replyTo, cc, bcc }),
    });
    const body = await r.text();
    let parsed = null;
    try { parsed = body ? JSON.parse(body) : null; } catch { /* keep raw */ }
    if (!r.ok) {
      const msg = parsed?.error || parsed?.message || body || `HTTP ${r.status}`;
      throw new Error(msg);
    }
    return parsed;
  }

  // Send a portal invite to a client (calls the invite-client Edge Function).
  async function inviteClientToPortal(clientId, redirectTo = null) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw new Error("Not signed in");
    const url = `${window.KINETIC_CONFIG.supabaseUrl}/functions/v1/invite-client`;
    const r = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        apikey: window.KINETIC_CONFIG.supabaseAnonKey,
      },
      body: JSON.stringify({ client_id: clientId, redirect_to: redirectTo }),
    });
    const body = await r.text();
    let parsed = null;
    try { parsed = body ? JSON.parse(body) : null; } catch { /* keep raw */ }
    if (!r.ok) {
      const msg = parsed?.error || parsed?.message || body || `HTTP ${r.status}`;
      throw new Error(msg);
    }
    return parsed || {};
  }

  // Look up an existing portal profile for a client (so we can show
  // "Invited" vs "Signed up" state on the client detail panel).
  async function getClientPortalStatus(clientId) {
    const { data, error } = await sb
      .from("profiles")
      .select("id, email, role, created_at")
      .eq("client_id", clientId)
      .maybeSingle();
    if (error) return null;
    return data || null;
  }

  // Targeted push to a single user (calls the push-user Edge Function).
  // Fire-and-forget: errors are swallowed so they don't block the calling action.
  async function pushUser({ user_id, title, body, channel = null, badge = null, data = null }) {
    try {
      if (!user_id) return { skipped: true };
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return { skipped: true };
      const url = `${window.KINETIC_CONFIG.supabaseUrl}/functions/v1/push-user`;
      const r = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
          apikey: window.KINETIC_CONFIG.supabaseAnonKey,
        },
        body: JSON.stringify({ user_id, title, body, channel, badge, data }),
      });
      const txt = await r.text();
      try { return JSON.parse(txt); } catch { return { ok: r.ok, raw: txt }; }
    } catch (err) {
      console.warn("[pushUser] failed:", err.message);
      return { ok: false, error: err.message };
    }
  }

  // Look up a client's linked auth user id (for pushing to them).
  async function getClientUserId(clientId) {
    const { data, error } = await sb
      .from("profiles")
      .select("id")
      .eq("client_id", clientId)
      .eq("role", "client")
      .maybeSingle();
    if (error) return null;
    return data?.id || null;
  }

  // Calls the claude-chat Edge Function (server-side proxy to Anthropic).
  // `messages` is an array of {role: "user"|"assistant"|"system", content: string}.
  // `options.system` is an alternative way to pass the system prompt.
  async function aiChat(messages, options = {}) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw new Error("Not signed in");
    const url = `${window.KINETIC_CONFIG.supabaseUrl}/functions/v1/claude-chat`;
    const r = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        apikey: window.KINETIC_CONFIG.supabaseAnonKey,
      },
      body: JSON.stringify({
        messages,
        system: options.system,
        model: options.model,
        max_tokens: options.max_tokens,
      }),
    });
    const body = await r.text();
    let parsed = null;
    try { parsed = body ? JSON.parse(body) : null; } catch { /* keep raw */ }
    if (!r.ok) {
      const msg = parsed?.error || parsed?.message || body || `HTTP ${r.status}`;
      throw new Error(msg);
    }
    if (parsed?.error) throw new Error(parsed.error);
    return parsed?.text || "";
  }

  return {
    getProfile,
    getClients, getClient, getClientCount,
    getProjects, getActiveProjectCount,
    getTasks, getOverdueTasks, getTasksDueToday, getTaskCounts, toggleTaskDone,
    getOutstandingInvoiceTotal,
    getUnsignedContractCount,
    getHandoffs, updateSalesDeal,
    getClientDetail, getProjectDetail,
    createTask, updateTask, deleteTask,
    createClient, updateClient, deleteClient,
    createProject, updateProject, deleteProject,
    getPipelineByStage, updateClientStage,
    getBookings, getBookingStats, createBooking, updateBooking, deleteBooking,
    getSettings, updateSettings,
    listTeam, listAllProfiles, updateProfileRole,
    getMyNotifPrefs, updateMyNotifPrefs,
    getFollowupCandidates, logClientContact,
    listWorkflows, getWorkflow, createWorkflow, updateWorkflow, deleteWorkflow, cloneWorkflow,
    listWorkflowRuns, startWorkflowRun, pauseWorkflowRun, resumeWorkflowRun, cancelWorkflowRun, getRunExecutions,
    aiGenerateWorkflow,
    getTransactions, createTransaction, deleteTransaction, getFinanceSnapshot, getMonthlyRevenue,
    getInvoices, getInvoice, createInvoice, updateInvoice, deleteInvoice,
    getContracts, getContract, createContract, updateContract, deleteContract,
    sendEmail, aiChat,
    pushUser, getClientUserId,
    inviteClientToPortal, getClientPortalStatus,
    getReports,
    getMyAccounts, useViewAs, setActiveClient, getMyClient, getMyDashboard, getMyMessages, sendMyMessage, markMessagesRead, clientSignContract,
    saveDeviceToken,
  };
})();
