export function createFakeD1() {
  const claims = new Map();
  const readings = [];
  const payments = [];

  async function run(sql, params) {
    await new Promise(resolve => setTimeout(resolve, 0));
    const statement = sql.replace(/\s+/g, " ").trim();

    if (statement.startsWith("INSERT INTO reading_claims")) {
      const [codeHash, claimId] = params;
      if (claims.has(codeHash)) return { meta: { changes: 0 } };
      claims.set(codeHash, { code_hash: codeHash, claim_id: claimId, status: "claimed" });
      return { meta: { changes: 1 } };
    }

    if (statement.startsWith("UPDATE reading_claims")) {
      const [codeHash, consumedAt, claimId] = params;
      const claim = claims.get(codeHash);
      if (!claim || claim.claim_id !== claimId || claim.status !== "claimed") {
        return { meta: { changes: 0 } };
      }
      claim.status = "consumed";
      claim.consumed_at = consumedAt;
      return { meta: { changes: 1 } };
    }

    if (statement.startsWith("DELETE FROM reading_claims")) {
      const [codeHash, claimId] = params;
      const claim = claims.get(codeHash);
      if (!claim || claim.claim_id !== claimId || claim.status !== "claimed") {
        return { meta: { changes: 0 } };
      }
      claims.delete(codeHash);
      return { meta: { changes: 1 } };
    }

    if (statement.startsWith("INSERT INTO lecturas")) {
      readings.push(params);
      return { meta: { changes: 1 } };
    }

    if (statement.startsWith("INSERT INTO clientes_pagos")) {
      payments.push(params);
      return { meta: { changes: 1 } };
    }

    throw new Error(`SQL no soportado por el fake D1: ${statement}`);
  }

  return {
    claims,
    readings,
    payments,
    prepare(sql) {
      return {
        bind(...params) {
          return { run: () => run(sql, params) };
        }
      };
    }
  };
}
