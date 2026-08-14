import { ApiError, apiErrorResponse, assertSameOrigin, getApiOrganizationContext } from "@/lib/auth/api-context";

export async function POST(request: Request, { params }: RouteContext<"/api/agent/tasks/[taskId]/cancel">) {
  try {
    assertSameOrigin(request);
    const { taskId } = await params;
    const { organization, supabase } = await getApiOrganizationContext();
    const completedAt = new Date().toISOString();
    const { data, error } = await supabase.from("agent_tasks").update({ status: "cancelled", cancellation_requested_at: completedAt, completed_at: completedAt, error_code: "USER_CANCELLED" }).eq("organization_id", organization.id).eq("id", taskId).in("status", ["queued", "running"]).select("id").maybeSingle();
    if (error) throw new Error("TASK_CANCEL_FAILED");
    if (!data) throw new ApiError(409, "TASK_NOT_CANCELLABLE", "This task has already reached a terminal state.");
    await supabase.from("agent_runs").update({ status: "cancelled", completed_at: completedAt, error_code: "USER_CANCELLED" }).eq("organization_id", organization.id).eq("task_id", taskId).in("status", ["queued", "running"]);
    return Response.json({ taskId, status: "cancelled" });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
