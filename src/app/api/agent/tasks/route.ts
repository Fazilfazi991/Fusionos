import { apiErrorResponse, getApiOrganizationContext } from "@/lib/auth/api-context";

export async function GET() {
  try {
    const { organization, supabase } = await getApiOrganizationContext();
    const { data, error } = await supabase.from("agent_tasks").select("id,title,status,created_at,error_code,agents!agent_tasks_organization_id_assigned_agent_id_fkey(name)").eq("organization_id", organization.id).order("created_at", { ascending: false }).limit(12);
    if (error) throw new Error("TASK_LIST_FAILED");
    return Response.json({ tasks: data.map((task) => ({ id: task.id, title: task.title, status: task.status, createdAt: task.created_at, errorCode: task.error_code, agentName: task.agents.name })) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
