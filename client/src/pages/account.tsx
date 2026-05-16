import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, User, Mail, Phone, Lock, Shield, CreditCard, FileText, Edit2, Camera, Check, AlertCircle, Smartphone, Laptop } from "lucide-react";
import Header from "@/components/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AccountPage() {
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState("Alex Johnson");
  const [bio, setBio] = useState("EV enthusiast and eco-warrior");
  const [email, setEmail] = useState("alex.johnson@example.com");
  const [phone, setPhone] = useState("+1 (555) 123-4567");
  const [twoFA, setTwoFA] = useState(false);
  const [planType, setPlanType] = useState("premium");

  const activeSessions = [
    { id: 1, device: "iPhone 14 Pro", browser: "Safari", location: "San Francisco, CA", lastActive: "Active now" },
    { id: 2, device: "MacBook Pro", browser: "Chrome", location: "San Francisco, CA", lastActive: "2 hours ago" },
  ];

  const paymentMethods = [
    { id: 1, type: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2025, isPrimary: true },
    { id: 2, type: "Mastercard", last4: "5555", expiryMonth: 6, expiryYear: 2026, isPrimary: false },
  ];

  const invoices = [
    { id: 1, date: "2026-03-01", amount: "$9.99", status: "Paid", invoice: "INV-2026-03" },
    { id: 2, date: "2026-02-01", amount: "$9.99", status: "Paid", invoice: "INV-2026-02" },
    { id: 3, date: "2026-01-01", amount: "$9.99", status: "Paid", invoice: "INV-2026-01" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800">
      <Header />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header with Back Button */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Account Settings</h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Manage your personal information and account security</p>
          </div>
        </div>

        {/* Personal Info Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-4">
                <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg p-3">
                  <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Personal Information</h2>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">Your profile details and bio</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditMode(!editMode)}
                className="flex items-center gap-2"
              >
                <Edit2 className="h-4 w-4" />
                {editMode ? "Done" : "Edit"}
              </Button>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Profile Picture */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Profile Picture</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Add or update your profile image</p>
                </div>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  Upload
                </Button>
              </div>

              {/* Name */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <label className="text-sm font-semibold text-neutral-900 dark:text-white">Name</label>
                {editMode ? (
                  <Input value={name} onChange={(e) => setName(e.target.value)} className="w-48" />
                ) : (
                  <span className="text-sm text-neutral-700 dark:text-neutral-300">{name}</span>
                )}
              </div>

              {/* Bio */}
              <div className="flex items-start justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <label className="text-sm font-semibold text-neutral-900 dark:text-white">Bio</label>
                {editMode ? (
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-48 px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-md dark:bg-neutral-800 text-sm"
                    rows={3}
                  />
                ) : (
                  <span className="text-sm text-neutral-700 dark:text-neutral-300 text-right max-w-xs">{bio}</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Details Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-green-100 dark:bg-green-900/30 rounded-lg p-3">
                <Mail className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Contact Details</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Your email and phone number</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Email */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Email Address</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Your primary email</p>
                </div>
                {editMode ? (
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} className="w-48" />
                ) : (
                  <span className="text-sm text-neutral-700 dark:text-neutral-300">{email}</span>
                )}
              </div>

              {/* Phone */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Phone Number</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">For account verification</p>
                </div>
                {editMode ? (
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-48" />
                ) : (
                  <span className="text-sm text-neutral-700 dark:text-neutral-300">{phone}</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-orange-100 dark:bg-orange-900/30 rounded-lg p-3">
                <Lock className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Security</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Password and authentication settings</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Change Password */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Change Password</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Update your password regularly</p>
                </div>
                <Button size="sm" variant="outline">Change</Button>
              </div>

              {/* Two-Factor Authentication */}
              <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Two-Factor Authentication</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Add an extra layer of security</p>
                </div>
                <Switch checked={twoFA} onCheckedChange={setTwoFA} />
              </div>

              {/* Active Sessions */}
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <label className="text-sm font-semibold text-neutral-900 dark:text-white mb-4 block">Active Sessions</label>
                <div className="space-y-3">
                  {activeSessions.map((session) => (
                    <div key={session.id} className="flex items-start justify-between p-3 bg-white dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700">
                      <div className="flex items-start gap-3">
                        <Smartphone className="h-5 w-5 text-neutral-600 dark:text-neutral-400 mt-0.5" />
                        <div>
                          <div className="text-sm font-medium text-neutral-900 dark:text-white">{session.device}</div>
                          <div className="text-xs text-neutral-600 dark:text-neutral-400">{session.browser} • {session.location}</div>
                          <div className="text-xs text-neutral-500 dark:text-neutral-500 mt-1">{session.lastActive}</div>
                        </div>
                      </div>
                      <Button size="sm" variant="ghost" className="text-xs text-red-600 hover:text-red-700">
                        Sign Out
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Billing & Subscription Section */}
        <Card className="glass-effect rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-300 mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-purple-100 dark:bg-purple-900/30 rounded-lg p-3">
                <CreditCard className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white mb-1">Billing & Subscription</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Payment methods and plan details</p>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t border-neutral-200 dark:border-neutral-700 pt-6">
              {/* Plan Type */}
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-semibold text-neutral-900 dark:text-white">Current Plan</label>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">Your subscription tier</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="capitalize">{planType}</Badge>
                  <Button size="sm" variant="outline">Upgrade</Button>
                </div>
              </div>

              {/* Payment Methods */}
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <label className="text-sm font-semibold text-neutral-900 dark:text-white mb-4 block">Payment Methods</label>
                <div className="space-y-3">
                  {paymentMethods.map((method) => (
                    <div key={method.id} className="flex items-center justify-between p-3 bg-white dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700">
                      <div className="flex items-center gap-3">
                        <CreditCard className="h-5 w-5 text-neutral-600 dark:text-neutral-400" />
                        <div>
                          <div className="text-sm font-medium text-neutral-900 dark:text-white">
                            {method.type} •••• {method.last4}
                          </div>
                          <div className="text-xs text-neutral-600 dark:text-neutral-400">
                            Expires {method.expiryMonth}/{method.expiryYear}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {method.isPrimary && <Badge variant="default">Primary</Badge>}
                        <Button size="sm" variant="ghost">Edit</Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button size="sm" variant="outline" className="mt-3 w-full">
                  Add Payment Method
                </Button>
              </div>

              {/* Invoice History */}
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <label className="text-sm font-semibold text-neutral-900 dark:text-white mb-4 block">Invoice History</label>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-700">
                        <th className="text-left py-2 px-3 font-medium text-neutral-700 dark:text-neutral-300">Invoice</th>
                        <th className="text-left py-2 px-3 font-medium text-neutral-700 dark:text-neutral-300">Date</th>
                        <th className="text-left py-2 px-3 font-medium text-neutral-700 dark:text-neutral-300">Amount</th>
                        <th className="text-left py-2 px-3 font-medium text-neutral-700 dark:text-neutral-300">Status</th>
                        <th className="text-left py-2 px-3 font-medium text-neutral-700 dark:text-neutral-300">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((invoice) => (
                        <tr key={invoice.id} className="border-b border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                          <td className="py-3 px-3">{invoice.invoice}</td>
                          <td className="py-3 px-3">{invoice.date}</td>
                          <td className="py-3 px-3 font-medium">{invoice.amount}</td>
                          <td className="py-3 px-3">
                            <Badge variant="default">{invoice.status}</Badge>
                          </td>
                          <td className="py-3 px-3">
                            <Button size="sm" variant="ghost" className="flex items-center gap-1">
                              <FileText className="h-4 w-4" />
                              Download
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex gap-4 justify-end mb-8">
          <Link href="/">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button className="bg-gradient-to-r from-blue-600 to-ev-primary">
            Save Changes
          </Button>
        </div>
      </main>
    </div>
  );
}
