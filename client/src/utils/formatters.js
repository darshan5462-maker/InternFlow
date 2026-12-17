export const formatDate = (value, fallback = '—') => {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

export const formatDateTime = (value, fallback = '—') => {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatStipend = (isPaid, stipend) => {
  if (isPaid === false || stipend?.period === 'Unpaid' || !stipend?.amount) {
    return 'Unpaid';
  }
  const currency = stipend.currency || 'INR';
  const amount = Number(stipend.amount).toLocaleString('en-IN');
  const period = stipend.period || 'Month';
  return `${currency === 'INR' ? '₹' : `${currency} `}${amount} / ${period}`;
};

export const getErrorMessage = (error, fallback = 'Something went wrong') => {
  const data = error?.response?.data;
  if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(' • ');
  }
  return data?.message || error?.message || fallback;
};

export const getInitials = (name = '') => {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';
};
