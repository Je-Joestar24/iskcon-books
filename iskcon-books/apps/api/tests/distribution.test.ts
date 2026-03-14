import { describe, it, expect, vi, beforeEach } from "vitest";
import { Request, Response, NextFunction } from "express";
import { DistributionsController } from "../src/modules/distributions/distributions.controller";
import { DistributionsService } from "../src/modules/distributions/distributions.service";
import { NotFoundError, ForbiddenError } from "../src/utils/errors";

// Mock the service so we test only controller behavior
vi.mock("../src/modules/distributions/distributions.service");

type RequestWithUser = Request & {
  user?: { id: string; role: string; identifier?: string; name?: string; status?: string };
};

function mockRequest(overrides: Partial<RequestWithUser> = {}): RequestWithUser {
  return {
    body: {},
    params: {},
    query: {},
    user: undefined,
    ...overrides,
  } as RequestWithUser;
}

function mockResponse(): Response {
  const res = {} as Response;
  res.status = vi.fn().mockReturnThis();
  res.json = vi.fn().mockReturnThis();
  return res;
}

function mockNext(): NextFunction {
  return vi.fn();
}

describe("DistributionsController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("create", () => {
    it("calls service with body and user id, returns 201 and data", async () => {
      const body = {
        stockSource: "PERSONAL" as const,
        paymentType: "FREE" as const,
        lines: [{ bookId: "book1", quantity: 2 }],
      };
      const req = mockRequest({ body, user: { id: "user1", role: "VOLUNTEER" } });
      const res = mockResponse();
      const next = mockNext();

      const created = { id: "batch1", status: "APPROVED", ...body };
      vi.mocked(DistributionsService.create).mockResolvedValue(created as any);

      await DistributionsController.create(req, res, next);

      expect(DistributionsService.create).toHaveBeenCalledWith(body, "user1");
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: created });
      expect(next).not.toHaveBeenCalled();
    });

    it("calls next with error when service throws", async () => {
      const req = mockRequest({ body: {}, user: { id: "u1", role: "VOLUNTEER" } });
      const res = mockResponse();
      const next = mockNext();
      const err = new Error("Validation failed");
      vi.mocked(DistributionsService.create).mockRejectedValue(err);

      await DistributionsController.create(req, res, next);

      expect(next).toHaveBeenCalledWith(err);
    });
  });

  describe("submit", () => {
    it("calls service with params.id and user id, returns 200 and data", async () => {
      const req = mockRequest({
        params: { id: "batch1" },
        user: { id: "user1", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      const result = { id: "batch1", status: "PENDING_APPROVAL" };
      vi.mocked(DistributionsService.submit).mockResolvedValue(result as any);

      await DistributionsController.submit(req, res, next);

      expect(DistributionsService.submit).toHaveBeenCalledWith("batch1", "user1");
      expect(res.status).not.toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: result });
      expect(next).not.toHaveBeenCalled();
    });

    it("calls next when service throws", async () => {
      const req = mockRequest({ params: { id: "batch1" }, user: { id: "u1", role: "VOLUNTEER" } });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.submit).mockRejectedValue(new ForbiddenError("Forbidden"));

      await DistributionsController.submit(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });

  describe("approve", () => {
    it("calls service with params.id and user id, returns 200 and data", async () => {
      const req = mockRequest({
        params: { id: "batch1" },
        user: { id: "coord1", role: "COORDINATOR" },
      });
      const res = mockResponse();
      const next = mockNext();
      const result = { id: "batch1", status: "APPROVED" };
      vi.mocked(DistributionsService.approve).mockResolvedValue(result as any);

      await DistributionsController.approve(req, res, next);

      expect(DistributionsService.approve).toHaveBeenCalledWith("batch1", "coord1");
      expect(res.json).toHaveBeenCalledWith({ success: true, data: result });
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe("reject", () => {
    it("calls service with params.id, user id, and body.reason", async () => {
      const req = mockRequest({
        params: { id: "batch1" },
        body: { reason: "Insufficient stock" },
        user: { id: "coord1", role: "ADMIN" },
      });
      const res = mockResponse();
      const next = mockNext();
      const result = { id: "batch1", status: "REJECTED" };
      vi.mocked(DistributionsService.reject).mockResolvedValue(result as any);

      await DistributionsController.reject(req, res, next);

      expect(DistributionsService.reject).toHaveBeenCalledWith("batch1", "coord1", "Insufficient stock");
      expect(res.json).toHaveBeenCalledWith({ success: true, data: result });
    });

    it("calls service with undefined reason when body.reason is missing", async () => {
      const req = mockRequest({
        params: { id: "batch1" },
        body: {},
        user: { id: "c1", role: "COORDINATOR" },
      });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.reject).mockResolvedValue({ id: "batch1", status: "REJECTED" } as any);

      await DistributionsController.reject(req, res, next);

      expect(DistributionsService.reject).toHaveBeenCalledWith("batch1", "c1", undefined);
    });
  });

  describe("list", () => {
    it("passes parsed query and volunteerId when user is VOLUNTEER", async () => {
      const req = mockRequest({
        query: { page: "2", limit: "10", status: "DRAFT", stockSource: "TEMPLE" },
        user: { id: "vol1", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      const result = {
        data: [],
        pagination: { page: 2, limit: 10, total: 0, totalPages: 0 },
      };
      vi.mocked(DistributionsService.findMany).mockResolvedValue(result as any);

      await DistributionsController.list(req, res, next);

      expect(DistributionsService.findMany).toHaveBeenCalledWith({
        page: 2,
        limit: 10,
        volunteerId: "vol1",
        status: "DRAFT",
        stockSource: "TEMPLE",
        paymentType: undefined,
      });
      expect(res.json).toHaveBeenCalledWith({ success: true, ...result });
    });

    it("does not pass volunteerId when user is not VOLUNTEER", async () => {
      const req = mockRequest({
        query: {},
        user: { id: "admin1", role: "ADMIN" },
      });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.findMany).mockResolvedValue({ data: [], pagination: {} } as any);

      await DistributionsController.list(req, res, next);

      expect(DistributionsService.findMany).toHaveBeenCalledWith({
        page: undefined,
        limit: undefined,
        volunteerId: undefined,
        status: undefined,
        stockSource: undefined,
        paymentType: undefined,
      });
    });

    it("passes paymentType when provided", async () => {
      const req = mockRequest({
        query: { paymentType: "PAID" },
        user: { id: "admin1", role: "ADMIN" },
      });
      const res = mockResponse();
      const next = mockNext();
      const result = { data: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 0 } };
      vi.mocked(DistributionsService.findMany).mockResolvedValue(result as any);

      await DistributionsController.list(req, res, next);

      expect(DistributionsService.findMany).toHaveBeenCalledWith({
        page: undefined,
        limit: undefined,
        volunteerId: undefined,
        status: undefined,
        stockSource: undefined,
        paymentType: "PAID",
      });
      expect(res.json).toHaveBeenCalledWith({ success: true, ...result });
    });

    it("calls next when service throws", async () => {
      const req = mockRequest({ user: { id: "u1", role: "VOLUNTEER" } });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.findMany).mockRejectedValue(new Error("DB error"));

      await DistributionsController.list(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });

  describe("listMine", () => {
    it("forces volunteerId to current user and parses query", async () => {
      const req = mockRequest({
        query: { page: "3", limit: "5", status: "APPROVED", stockSource: "PERSONAL", paymentType: "FREE" },
        user: { id: "volX", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      const result = {
        data: [],
        pagination: { page: 3, limit: 5, total: 0, totalPages: 0 },
      };
      vi.mocked(DistributionsService.findMany).mockResolvedValue(result as any);

      await DistributionsController.listMine(req, res, next);

      expect(DistributionsService.findMany).toHaveBeenCalledWith({
        page: 3,
        limit: 5,
        volunteerId: "volX",
        status: "APPROVED",
        stockSource: "PERSONAL",
        paymentType: "FREE",
      });
      expect(res.json).toHaveBeenCalledWith({ success: true, ...result });
      expect(next).not.toHaveBeenCalled();
    });

    it("calls next when service throws", async () => {
      const req = mockRequest({
        query: {},
        user: { id: "volX", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.findMany).mockRejectedValue(new Error("DB error"));

      await DistributionsController.listMine(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });

  describe("mySummary", () => {
    it("calls service with volunteerId and parsed dates", async () => {
      const req = mockRequest({
        query: { from: "2024-01-01", to: "2024-02-01" },
        user: { id: "vol1", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      const summary = {
        totalBatches: 5,
        totalBooks: 120,
        approvedBatches: 3,
        pendingBatches: 1,
        rejectedBatches: 1,
        templeBooks: 80,
        personalBooks: 40,
        paidBooks: 50,
        freeBooks: 70,
        totalPaidAmount: 250,
      };
      vi.mocked(DistributionsService.getVolunteerSummary).mockResolvedValue(summary as any);

      await DistributionsController.mySummary(req, res, next);

      expect(DistributionsService.getVolunteerSummary).toHaveBeenCalledTimes(1);
      const arg = vi.mocked(DistributionsService.getVolunteerSummary).mock.calls[0][0];
      expect(arg.volunteerId).toBe("vol1");
      expect(arg.from).toEqual(new Date("2024-01-01"));
      expect(arg.to).toEqual(new Date("2024-02-01"));
      expect(res.json).toHaveBeenCalledWith({ success: true, data: summary });
      expect(next).not.toHaveBeenCalled();
    });

    it("omits dates when not provided", async () => {
      const req = mockRequest({
        query: {},
        user: { id: "vol1", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.getVolunteerSummary).mockResolvedValue({} as any);

      await DistributionsController.mySummary(req, res, next);

      const arg = vi.mocked(DistributionsService.getVolunteerSummary).mock.calls[0][0];
      expect(arg.volunteerId).toBe("vol1");
      expect(arg.from).toBeUndefined();
      expect(arg.to).toBeUndefined();
    });

    it("calls next when service throws", async () => {
      const req = mockRequest({
        query: {},
        user: { id: "vol1", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.getVolunteerSummary).mockRejectedValue(new Error("DB error"));

      await DistributionsController.mySummary(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });

  describe("getById", () => {
    it("returns 200 and data when batch exists and user is not VOLUNTEER", async () => {
      const batch = { id: "batch1", volunteerId: "other", status: "APPROVED" };
      const req = mockRequest({
        params: { id: "batch1" },
        user: { id: "admin1", role: "ADMIN" },
      });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.findById).mockResolvedValue(batch as any);

      await DistributionsController.getById(req, res, next);

      expect(res.status).not.toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: batch });
    });

    it("returns 200 when VOLUNTEER views own distribution", async () => {
      const batch = { id: "batch1", volunteerId: "vol1", status: "DRAFT" };
      const req = mockRequest({
        params: { id: "batch1" },
        user: { id: "vol1", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.findById).mockResolvedValue(batch as any);

      await DistributionsController.getById(req, res, next);

      expect(res.json).toHaveBeenCalledWith({ success: true, data: batch });
    });

    it("returns 403 when VOLUNTEER views another user's distribution", async () => {
      const batch = { id: "batch1", volunteerId: "other-vol", status: "DRAFT" };
      const req = mockRequest({
        params: { id: "batch1" },
        user: { id: "vol1", role: "VOLUNTEER" },
      });
      const res = mockResponse();
      const next = mockNext();
      vi.mocked(DistributionsService.findById).mockResolvedValue(batch as any);

      await DistributionsController.getById(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: "You can only view your own distributions",
      });
      expect(next).not.toHaveBeenCalled();
    });

    it("calls next when service throws NotFoundError", async () => {
      const req = mockRequest({ params: { id: "missing" }, user: { id: "u1", role: "ADMIN" } });
      const res = mockResponse();
      const next = mockNext();
      const notFoundErr = new NotFoundError("Distribution");
      vi.mocked(DistributionsService.findById).mockRejectedValue(notFoundErr);

      await DistributionsController.getById(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      const received = vi.mocked(next).mock.calls[0][0] as Error & { statusCode?: number };
      expect(received).toBe(notFoundErr);
      expect(received.message).toBe("Distribution not found");
      expect(received.statusCode).toBe(404);
    });
  });
});
