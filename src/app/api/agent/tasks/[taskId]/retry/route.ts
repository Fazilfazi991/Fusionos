import { ApiError, apiErrorResponse, assertSameOrigin, getApiOrganizationContext } from "@/lib/auth/api-context";

export async function POST(request: Request, { params }: RouteContext<"/api/agent/tasks/[taskId]/retry">) {
  try {
    assertSameOrigin(request);
    const { taskId } = await params;
    const { organization, supabase, userId } = await getApiOrganizationContext();
    const { data: allowed } = await supabase.rpc("can_execute_agents", { p_organization_id: organization.id });
    if (!allowed) throw new ApiError(403, "AGENT_EXECUTION_DENIED", "Your role cannot retry agent tasks.");
    const { data: original, error } = await supabase.from("agent_tasks").select("conversation_id,assigned_agent_id,parent_task_id,title,instructions,priority,token_budget,max_attempts").eq("organization_id", organization.id).eq("id", taskId).in("status", ["failed", "cancelled"]).maybeSingle();
    if (error) throw new Error("TASK_RETRY_LOOKUP_FAILED");
    if (!original) throw new ApiError(409, "TASK_NOT_RETRYABLE", "Only failed or cancelled tasks can be retried.");
    const { data: retry, error: retryError } = await supabase.from("agent_tasks").insert({ organization_id: organization.id, conversation_id: original.conversation_id, requested_by_user_id: userId, assigned_agent_id: original.assigned_agent_id, parent_task_id: original.parent_task_id, retry_of_task_id: taskId, title: original.title, instructions: original.instructions, priority: original.priority, token_budget: original.token_budget, max_attempts: original.max_attempts }).select("id,status").single();
    if (retryError) throw new Error("TASK_RETRY_CREATE_FAILED");
    return Response.json({ taskId: retry.id, status: retry.status });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
