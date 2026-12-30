const stateLabels: Record<string, string> = {
  DRAFT: "مسودة",
  UNDER_REVIEW: "قيد المراجعة",
  APPROVED: "معتمد",
  PUBLISHED: "منشور",
};

export function stateLabel(state: string | undefined): string {
  return stateLabels[state ?? "DRAFT"] ?? state ?? "";
}
