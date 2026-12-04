const credentialFormat = /^HCATT:v1:[A-Za-z0-9_-]{43}$/;

export function digitalIdState(data) {
  const status = data?.credential_status;
  if (status === 'active' && typeof data.qr_payload === 'string' && credentialFormat.test(data.qr_payload)
    && data.qr_payload.length === 52) {
    return 'active';
  }
  return status === 'not_issued' || status === 'revoked' ? status : 'unavailable';
}
