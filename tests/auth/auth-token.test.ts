import { describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "@/lib/auth-token";

describe("auth-token — JWT signing & verification (jose HS256)", () => {
  it("menandatangani dan memverifikasi token sesi mahasiswa dengan benar", async () => {
    const token = await signSessionToken({
      userId: "user_123",
      role: "STUDENT",
      email: "mhs@uin-malang.ac.id",
      name: "Mahasiswa Uji",
      nim: "230605110001",
    });

    const payload = await verifySessionToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe("user_123");
    expect(payload?.role).toBe("STUDENT");
    expect(payload?.nim).toBe("230605110001");
  });

  it("menolak token tidak valid atau dimodifikasi", async () => {
    const token = await signSessionToken({
      userId: "admin_1",
      role: "ADMIN",
      email: "admin@kompleksitas.ac.id",
      name: "Admin",
      nim: "ADMIN-001",
    });

    expect(await verifySessionToken("bukan.token.jwt")).toBeNull();
    expect(await verifySessionToken(`${token}tampered`)).toBeNull();
  });
});
