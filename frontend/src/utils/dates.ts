export function isAssignmentOverdue(deadline: string): boolean {
  if (!deadline) return false;
  const parsed = deadline.includes('T')
    ? new Date(deadline)
    : new Date(`${deadline}T23:59:59`);
  return !Number.isNaN(parsed.getTime()) && new Date() > parsed;
}

export function formatDateDDMMYYYY(dateInput: string): string {
  if (!dateInput) return 'No date';
  const date = dateInput.includes('T')
    ? new Date(dateInput)
    : new Date(`${dateInput}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateInput;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateTimeDDMMYYYY(isoString: string): string {
  if (!isoString) return 'No date';
  const date = isoString.includes('T')
    ? new Date(isoString)
    : new Date(`${isoString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoString;
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${formatDateDDMMYYYY(isoString)}, ${hours}:${minutes}`;
}

export function formatDueDate(deadline: string): string {
  if (!deadline) return 'No deadline';
  return formatDateTimeDDMMYYYY(deadline);
}
