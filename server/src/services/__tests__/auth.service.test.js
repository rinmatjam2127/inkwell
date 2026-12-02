import { jest } from "@jest/globals";
import bcrypt from "bcrypt";

// 1. Create mock objects with jest.fn() properties
const mockUserRepository = {
  findByEmail: jest.fn(),
  create: jest.fn(),
};

const mockTokenService = {
  issueTokens: jest.fn(() => ({
    accessToken: "fake-access",
    refreshToken: "fake-refresh",
  })),
};

// 2. Mock ES modules before importing the service
jest.unstable_mockModule("../../repositories/user.repository.js", () => ({
  UserRepository: mockUserRepository,
}));

jest.unstable_mockModule("../token.service.js", () => ({
  TokenService: mockTokenService,
}));

// 3. Dynamically import AuthService and its custom errors
const {
  AuthService,
  EmailAlreadyRegisteredError,
  WeakPasswordError,
  InvalidCredentialsError,
  ValidationError,
} = await import("../auth.service.js");

const VALID_PASSWORD = "correcthorse";
let passwordHash;

beforeAll(async () => {
  passwordHash = await bcrypt.hash(VALID_PASSWORD, 10);
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe("AuthService.register", () => {
  test("creates a user and issues tokens for valid input (row 1)", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue({ id: "u1", email: "a@x.com" });

    const result = await AuthService.register({
      email: "a@x.com",
      displayName: "Alice",
      password: "correcthorse",
    });

    expect(result.user.id).toBe("u1");
    expect(result.accessToken).toBe("fake-access");
  });

  test("returns a public user shape — no passwordHash or email (goal: no raw row leak)", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue({
      id: "u1",
      email: "a@x.com",
      displayName: "Alice",
      passwordHash: "super-secret-hash",
    });

    const result = await AuthService.register({
      email: "a@x.com",
      displayName: "Alice",
      password: VALID_PASSWORD,
    });

    expect(result.user).toEqual({ id: "u1", displayName: "Alice" });
    expect(result.user.passwordHash).toBeUndefined();
    expect(result.user.email).toBeUndefined();
  });

  test("rejects an already-registered email (row 2)", async () => {
    mockUserRepository.findByEmail.mockResolvedValue({ id: "existing" });

    await expect(
      AuthService.register({
        email: "a@x.com",
        displayName: "Alice",
        password: "correcthorse",
      })
    ).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
  });

  test("rejects a 7-character password (row 3, boundary)", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);

    await expect(
      AuthService.register({
        email: "a@x.com",
        displayName: "Alice",
        password: "1234567",
      })
    ).rejects.toBeInstanceOf(WeakPasswordError);
  });

  test("accepts an 8-character password (row 4, boundary)", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue({ id: "u1" });

    await expect(
      AuthService.register({
        email: "a@x.com",
        displayName: "Alice",
        password: "12345678",
      })
    ).resolves.toBeDefined();
  });

  test("rejects a missing email (row 5, white-box branch)", async () => {
    await expect(
      AuthService.register({
        email: "",
        displayName: "Alice",
        password: "correcthorse",
      })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  test("converts a repository failure into EmailAlreadyRegisteredError, not a leaked error (row 6, white-box branch)", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockRejectedValue(
      new Error("unique constraint violated")
    );

    await expect(
      AuthService.register({
        email: "a@x.com",
        displayName: "Alice",
        password: "correcthorse",
      })
    ).rejects.toBeInstanceOf(EmailAlreadyRegisteredError);
  });
});

describe("AuthService.login", () => {
  const storedUser = () => ({
    id: "u1",
    email: "a@x.com",
    displayName: "Alice",
    passwordHash, // set in beforeAll
  });

  test("returns tokens and a public user for valid credentials", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(storedUser());

    const result = await AuthService.login({
      email: "a@x.com",
      password: VALID_PASSWORD,
    });

    expect(result.accessToken).toBe("fake-access");
    expect(result.user).toEqual({ id: "u1", displayName: "Alice" });
    expect(result.user.passwordHash).toBeUndefined();
  });

  test("rejects a wrong password with InvalidCredentialsError — does not crash (regression: logger import)", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(storedUser());

    await expect(
      AuthService.login({ email: "a@x.com", password: "wrong-password" })
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  test("rejects an unknown email with InvalidCredentialsError", async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);

    await expect(
      AuthService.login({ email: "ghost@x.com", password: VALID_PASSWORD })
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });
});