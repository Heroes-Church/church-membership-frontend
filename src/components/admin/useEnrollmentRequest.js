import { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import { displayDate } from './followUpDisplay';

export function enrollmentDate(value, withTime = false) {
  const utc = value?.includes(' ') ? value.replace(' ', 'T') + 'Z' : value;
  return displayDate(utc, withTime);
}

export function useEnrollmentRequest(path, revision = 0) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    apiRequest(path, { signal: controller.signal }).then((response) => {
      if (!controller.signal.aborted) setResult({ path, revision, response });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ path, revision, error });
    });
    return () => controller.abort();
  }, [path, revision]);

  return result?.path === path && result.revision === revision ? result : null;
}

export function enrollmentError(error) {
  if (error.status === 401) return 'Your sign-in has expired. Sign in again to continue.';
  if (error.status === 403) return 'Your account does not have permission for this operation.';
  if (error.status === 404) return 'This record is unavailable.';
  if (error.status === 409 || error.status === 422) return error.message;
  return 'Could not complete the request. Try again.';
}
