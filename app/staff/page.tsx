import { redirect } from "next/navigation";
import { requireStaffPage } from "@/lib/auth/session";
import { staffHomePath } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

/** /staff is a role router: each job has its own space. */
export default async function StaffIndexPage() {
  const { role } = await requireStaffPage("/staff");
  redirect(staffHomePath(role));
}
