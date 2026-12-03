"use client";
import { useState } from "react";
export function SalaryNote({ company, title, salary }: { company: string; title: string; salary: { min: number; max: number; currency: string; interval: string } }) {
  const [target, setTarget] = useState(String(salary.max));
  const amount = Number(target);
  return <details><summary>Prepare a salary discussion</summary>
    <label>Target pay ({salary.currency} / {salary.interval})<input type="number" min="1" value={target} onChange={event => setTarget(event.target.value)}/></label>
    {amount > 0 && Number.isFinite(amount) && <p>Thank you for discussing the {title} role at {company}. The posting lists {salary.currency} {salary.min.toLocaleString()}–{salary.max.toLocaleString()} per {salary.interval}. My target is {salary.currency} {amount.toLocaleString()} per {salary.interval}. Is there flexibility at that level?</p>}
  </details>;
}
