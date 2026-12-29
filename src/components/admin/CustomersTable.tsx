"use client";

import { useMemo, useState } from "react";
import CustomerDetailsPanel from "@/components/admin/CustomerDetailsPanel";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt: Date | string;
  totalOrders: number;
};

type CustomersTableProps = {
  customers: Customer[];
};

export default function CustomersTable({
  customers,
}: CustomersTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const searchTerm = search.toLowerCase().trim();

      const matchesSearch =
        customer.name.toLowerCase().includes(searchTerm) ||
        customer.email.toLowerCase().includes(searchTerm) ||
        (customer.phone ?? "").toLowerCase().includes(searchTerm);

      const matchesStatus =
        statusFilter === "ALL" || customer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [customers, search, statusFilter]);

  const formatDate = (date: Date | string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-[#E9E1D8] bg-white">
        {/* Search and Filters */}
        <div className="flex flex-col gap-4 border-b border-[#E9E1D8] p-5 md:flex-row md:items-center md:justify-between">
          <div className="w-full md:max-w-md">
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full rounded-lg border border-[#E9E1D8] px-4 py-3 text-sm outline-none transition focus:border-[#927B68]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-[#E9E1D8] bg-white px-4 py-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value="ALL">All Customers</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-212.5 text-left">
            <thead className="bg-[#FCFAF7]">
              <tr className="text-xs uppercase tracking-wider text-gray-500">
                <th className="px-6 py-4 font-medium">Customer</th>
                <th className="px-6 py-4 font-medium">Phone</th>
                <th className="px-6 py-4 font-medium">Orders</th>
                <th className="px-6 py-4 font-medium">Joined</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 text-right font-medium">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E9E1D8]">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-gray-500"
                  >
                    No customers found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="transition hover:bg-[#FCFAF7]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E9E1D8] font-semibold text-[#30201F]">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-medium text-[#30201F]">
                            {customer.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-600">
                      {customer.phone || "—"}
                    </td>

                    <td className="px-6 py-4">
                      <span className="rounded-full bg-[#FCFAF7] px-3 py-1 text-sm font-medium text-[#30201F]">
                        {customer.totalOrders}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatDate(customer.createdAt)}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          customer.status === "ACTIVE"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {customer.status}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedCustomerId(customer.id)}
                        className="rounded-lg border border-[#927B68] px-4 py-2 text-sm font-medium text-[#927B68] transition hover:bg-[#927B68] hover:text-white"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="border-t border-[#E9E1D8] px-6 py-4 text-sm text-gray-500">
          Showing {filteredCustomers.length} of {customers.length} customers
        </div>
      </div>

      {selectedCustomerId && (
        <CustomerDetailsPanel
          customerId={selectedCustomerId}
          onClose={() => setSelectedCustomerId(null)}
        />
      )}
    </>
  );
}