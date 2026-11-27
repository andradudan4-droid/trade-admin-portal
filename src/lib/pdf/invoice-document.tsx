import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import path from "node:path";
import type { Company, Invoice } from "@/lib/types";

const GOLD = "#a9812f";
const INK = "#1c1712";
const MUTED = "#7a6f5c";
const BORDER = "#e6ddc8";
const BAND = "#f7f3e8";

const styles = StyleSheet.create({
  page: {
    paddingTop: 44,
    paddingHorizontal: 44,
    paddingBottom: 56,
    fontSize: 9.5,
    color: INK,
    fontFamily: "Helvetica",
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 28,
  },
  title: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 2,
  },
  logo: { width: 64, height: 64, borderRadius: 32 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  label: { fontFamily: "Helvetica-Bold", fontSize: 8, letterSpacing: 0.5, color: MUTED },
  value: { marginTop: 2, marginBottom: 8 },
  companyBlock: { alignItems: "flex-end", textAlign: "right" },
  companyLine: { color: MUTED, marginBottom: 1 },
  sectionLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    letterSpacing: 0.5,
    color: INK,
    marginBottom: 8,
    marginTop: 8,
  },
  table: { marginTop: 4 },
  tableHeaderRow: { flexDirection: "row", paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: BORDER },
  tableRow: { flexDirection: "row", backgroundColor: BAND, paddingVertical: 8, paddingHorizontal: 10 },
  tableRowSpacer: { height: 3 },
  colDescription: { flex: 4 },
  colQty: { flex: 1, textAlign: "right" },
  colUnitPrice: { flex: 1.4, textAlign: "right" },
  colTotal: { flex: 1.4, textAlign: "right" },
  tableHeaderText: { fontFamily: "Helvetica-Bold", color: MUTED, fontSize: 8, letterSpacing: 0.5 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
  },
  totalLabel: { fontFamily: "Helvetica-Bold", fontSize: 12, letterSpacing: 0.5 },
  totalValue: { fontFamily: "Helvetica-Bold", fontSize: 18, color: GOLD },
  bankRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 28 },
  notice: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    marginTop: 28,
    marginBottom: 10,
  },
  thanks: { color: MUTED, marginBottom: 2 },
  footer: {
    position: "absolute",
    left: 44,
    right: 44,
    bottom: 32,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    fontSize: 9,
    color: MUTED,
  },
});

function money(amount: number) {
  return `£${amount.toFixed(2)}`;
}

function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function InvoiceDocument({
  invoice,
  company,
}: {
  invoice: Invoice;
  company: Company;
}) {
  const logoPath = path.join(process.cwd(), "public", "icons", "icon-512.png");
  const companyAddress = [company.address_line1, company.address_line2, company.city, company.postcode]
    .filter(Boolean)
    .join(", ");
  const hasBankDetails =
    company.bank_name || company.bank_account_number || company.bank_sort_code;

  return (
    <Document title={`Invoice ${invoice.invoice_number}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>INVOICE</Text>
          <Image src={logoPath} style={styles.logo} />
        </View>

        <View style={styles.infoRow}>
          <View>
            <Text style={styles.label}>DATE ISSUED</Text>
            <Text style={styles.value}>{formatDate(invoice.created_at)}</Text>

            <Text style={styles.label}>BILLED TO</Text>
            <Text style={styles.value}>{invoice.customer_name}</Text>

            {(invoice.customer_address_line1 || invoice.customer_city) && (
              <>
                <Text style={styles.label}>ADDRESS</Text>
                <Text style={styles.value}>
                  {[invoice.customer_address_line1, invoice.customer_address_line2]
                    .filter(Boolean)
                    .join(", ")}
                  {"\n"}
                  {[invoice.customer_city, invoice.customer_postcode].filter(Boolean).join(", ")}
                </Text>
              </>
            )}

            {invoice.job_start_date && (
              <>
                <Text style={styles.label}>JOB START DATE</Text>
                <Text style={styles.value}>{formatDate(invoice.job_start_date)}</Text>
              </>
            )}
          </View>

          <View style={styles.companyBlock}>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 11, marginBottom: 4 }}>
              {company.name}
            </Text>
            {companyAddress && <Text style={styles.companyLine}>{companyAddress}</Text>}
            {company.phone && <Text style={styles.companyLine}>Phone: {company.phone}</Text>}
            {company.email && <Text style={styles.companyLine}>Email: {company.email}</Text>}
            {company.owner_name && <Text style={styles.companyLine}>{company.owner_name}</Text>}
            {company.registration_number && (
              <Text style={styles.companyLine}>Reg No. {company.registration_number}</Text>
            )}
          </View>
        </View>

        <Text style={styles.sectionLabel}>PAYMENT(S)</Text>
        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.colDescription, styles.tableHeaderText]}>DESCRIPTION</Text>
            <Text style={[styles.colQty, styles.tableHeaderText]}>QTY</Text>
            <Text style={[styles.colUnitPrice, styles.tableHeaderText]}>UNIT PRICE</Text>
            <Text style={[styles.colTotal, styles.tableHeaderText]}>TOTAL</Text>
          </View>
          <View style={styles.tableRowSpacer} />
          {invoice.line_items.map((item, i) => (
            <View key={i}>
              <View style={styles.tableRow}>
                <Text style={styles.colDescription}>{item.description}</Text>
                <Text style={styles.colQty}>{item.quantity}</Text>
                <Text style={styles.colUnitPrice}>{money(item.unit_price)}</Text>
                <Text style={styles.colTotal}>{money(item.quantity * item.unit_price)}</Text>
              </View>
              <View style={styles.tableRowSpacer} />
            </View>
          ))}
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>TOTAL</Text>
          <Text style={styles.totalValue}>{money(invoice.total)}</Text>
        </View>

        <View style={styles.bankRow}>
          {hasBankDetails && (
            <View>
              <Text style={styles.sectionLabel}>PAY BY BANK TRANSFER</Text>
              {company.bank_name && <Text style={styles.companyLine}>Bank: {company.bank_name}</Text>}
              {company.bank_account_name && (
                <Text style={styles.companyLine}>Account name: {company.bank_account_name}</Text>
              )}
              {company.bank_account_number && (
                <Text style={styles.companyLine}>Account number: {company.bank_account_number}</Text>
              )}
              {company.bank_sort_code && (
                <Text style={styles.companyLine}>Sort code: {company.bank_sort_code}</Text>
              )}
            </View>
          )}
        </View>

        {invoice.notes && (
          <>
            <Text style={styles.sectionLabel}>NOTES</Text>
            <Text style={{ color: MUTED }}>{invoice.notes}</Text>
          </>
        )}

        <Text style={styles.notice}>If you have any questions please do not hesitate to ask!</Text>
        <Text style={styles.thanks}>Thank you for your business,</Text>
        <Text style={styles.thanks}>{company.name}</Text>

        <View style={styles.footer} fixed>
          {company.phone && <Text>{company.phone}</Text>}
          {company.email && <Text>{company.email}</Text>}
        </View>
      </Page>
    </Document>
  );
}
