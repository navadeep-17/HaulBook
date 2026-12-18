import { monthWindow } from "../utils/dates.js";
import { allowFields } from "../utils/validate.js";
import { monthlyRecords, currentBusiness } from "../repositories/reporting.js";

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

export async function report(db, userId, query, detailed) {
  allowFields(query, ["month"]);
  const window = monthWindow(query.month);
  const [{ completed, receipts, outflows }, current] = await Promise.all([
    monthlyRecords(db, userId, window, detailed),
    detailed ? null : currentBusiness(db, userId, new Date()),
  ]);
  const revenuePaise = sum(completed.days,"amount");
  const collectionsPaise = sum(receipts,"amount");
  const expensesPaise = sum(outflows.days,"amount");
  const metrics = { revenuePaise, collectionsPaise, expensesPaise, completedCount: sum(completed.days,"count"),
    operatingSurplusPaise: revenuePaise-expensesPaise, cashSurplusPaise: collectionsPaise-expensesPaise };
  if (!detailed) return { month: query.month, metrics, ...current };

  const days = (window.end-window.start)/86400000;
  const daily = Array.from({ length: days }, (_, index) => ({
    date: query.month+"-"+String(index+1).padStart(2,"0"), revenuePaise:0, collectionsPaise:0, expensesPaise:0,
  }));
  for (const [key, rows] of Object.entries({ revenuePaise:completed.days, collectionsPaise:receipts, expensesPaise:outflows.days })) {
    for (const row of rows) daily[Number(row._id.slice(-2))-1][key] = row.amount;
  }
  return { month:query.month, metrics, daily, categories:outflows.categories, customers:completed.customers,
    routes:completed.routes.map(row => ({ areas:JSON.parse(row._id), amount:row.amount })) };
}
