// Dev only. Drop cached copies of every script, then reload.
export async function fresh() { await Promise.all([...document.scripts].filter(s => s.src).map(s => fetch(s.src, { cache: 'reload' }))); await fetch('/', { cache: 'reload' }); location.href = '/?r=' + Date.now(); }
