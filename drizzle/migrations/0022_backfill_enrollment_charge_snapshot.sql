UPDATE public.enrollment_forms e SET expected_amount_cents = (p.n::numeric*100)::bigint
FROM (SELECT id, replace(btrim(regexp_replace(translate(COALESCE(price,''),'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫٬','01234567890123456789.,'),'[^0-9.,-]','','g'),'.'),',','') AS n FROM public.courses) p
WHERE e.course_id = p.id AND e.expected_amount_cents IS NULL
  AND p.n ~ '^[0-9]+(\.[0-9]{1,2})?$' AND p.n::numeric > 0;