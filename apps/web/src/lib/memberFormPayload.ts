/** Build PUT /members/:id body from edit form values. */
export function buildMemberUpdateBody(values: {
  firstName: string;
  lastName: string;
  middleName?: string;
  gender?: string;
  dateOfBirth?: string;
  phone?: string;
  whatsappNumber?: string;
  alternatePhone?: string;
  email?: string;
  address?: string;
  city?: string;
  country?: string;
  occupation?: string;
  voicePart?: string;
  departmentId?: string;
  joinDate?: string;
  status: string;
  isBaptized: boolean;
  isConfirmed: boolean;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  notes?: string;
}): Record<string, unknown> {
  const body: Record<string, unknown> = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    status: values.status,
    isBaptized: Boolean(values.isBaptized),
    isConfirmed: Boolean(values.isConfirmed),
  };

  const opt = (key: string, value: string | undefined) => {
    if (value === undefined) return;
    const trimmed = value.trim();
    body[key] = trimmed === '' ? null : trimmed;
  };

  opt('middleName', values.middleName);
  opt('gender', values.gender);
  opt('phone', values.phone);
  opt('whatsappNumber', values.whatsappNumber);
  opt('alternatePhone', values.alternatePhone);
  opt('email', values.email);
  opt('address', values.address);
  opt('city', values.city);
  opt('country', values.country);
  opt('occupation', values.occupation);
  opt('voicePart', values.voicePart);
  opt('departmentId', values.departmentId);
  opt('emergencyContactName', values.emergencyContactName);
  opt('emergencyContactPhone', values.emergencyContactPhone);
  opt('notes', values.notes);

  if (values.dateOfBirth?.trim()) {
    body.dateOfBirth = new Date(values.dateOfBirth).toISOString();
  } else {
    body.dateOfBirth = null;
  }

  if (values.joinDate?.trim()) {
    body.joinDate = new Date(values.joinDate).toISOString();
  }

  return body;
}
