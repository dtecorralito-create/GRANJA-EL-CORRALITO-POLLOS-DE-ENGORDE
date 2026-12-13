-- 0026: el control de peso semanal guarda también la uniformidad (% de aves a ±10 % del promedio)
-- y el coeficiente de variación cuando se registra desde una lista de pesos individuales.
-- Re-ejecutable.
alter table public.control_peso add column if not exists uniformidad_pct numeric(5,1)
  check (uniformidad_pct is null or (uniformidad_pct >= 0 and uniformidad_pct <= 100));
alter table public.control_peso add column if not exists cv_pct numeric(5,1)
  check (cv_pct is null or cv_pct >= 0);
