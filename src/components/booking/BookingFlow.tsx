"use client";

import { useState, useCallback } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase-client";
import { StepServiceSelect } from "@/components/booking/StepServiceSelect";
import { StepStaffSelect } from "@/components/booking/StepStaffSelect";
import { StepDateSlotPicker } from "@/components/booking/StepDateSlotPicker";
import { StepContactForm } from "@/components/booking/StepContactForm";
import { BookingConfirmation } from "@/components/booking/BookingConfirmation";
import type { SlotWithStaff } from "@/types";

type Props = {
  business: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    description: string | null;
    timezone: string;
    branding_color: string | null;
  };
};

type PublicService = {
  id: string;
  name: string;
  duration_minutes: number;
  price: number;
};

type PublicStaff = {
  id: string;
  name: string;
};

type Step = "service" | "staff" | "date-slot" | "contact" | "confirm";

export function BookingFlow({ business }: Props) {
  const [step, setStep] = useState<Step>("service");
  const [selectedService, setSelectedService] = useState<PublicService | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<PublicStaff | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotWithStaff | null>(null);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [bookingPending, setBookingPending] = useState(false);
  const [confirmData, setConfirmData] = useState<{
    bookingId: string;
    cancelToken: string;
    serviceName: string;
    staffName: string;
    startTime: string;
  } | null>(null);

  const handleServiceSelect = useCallback((service: PublicService) => {
    setSelectedService(service);
    setSelectedStaff(null);
    setSelectedSlot(null);
    setStep("staff");
  }, []);

  const handleStaffSelect = useCallback((staff: PublicStaff | null) => {
    setSelectedStaff(staff);
    setSelectedSlot(null);
    setStep("date-slot");
  }, []);

  const handleSlotSelect = useCallback(
    (_date: string, slot: SlotWithStaff) => {
      setSelectedSlot(slot);
      setStep("contact");
    },
    [],
  );

  const handleBackToServices = useCallback(() => {
    setSelectedService(null);
    setSelectedStaff(null);
    setSelectedSlot(null);
    setStep("service");
  }, []);

  const handleBackToStaff = useCallback(() => {
    setSelectedStaff(null);
    setSelectedSlot(null);
    setStep("staff");
  }, []);

  const handleBackToSlots = useCallback(() => {
    setSelectedSlot(null);
    setStep("date-slot");
  }, []);

  const handleSubmitBooking = useCallback(async () => {
    setError(null);
    setBookingPending(true);

    if (!selectedService || !selectedSlot || !contactName || !contactEmail) {
      setError("Please fill in all required fields");
      setBookingPending(false);
      return;
    }

    const { data, error } = await supabase.functions.invoke(
      "create-booking",
      {
        body: {
          business_id: business.id,
          staff_id: selectedSlot.staff_id,
          service_id: selectedService.id,
          customer_name: contactName.trim(),
          customer_email: contactEmail.trim(),
          customer_phone: contactPhone.trim() || null,
          start_time: selectedSlot.start_time,
          app_url: window.location.origin,
        },
      },
    );

    if (error) {
      if (
        error.message?.includes("no longer available") ||
        error.message?.includes("just taken")
      ) {
        setError("Sorry, this time slot was just taken. Please choose another.");
      } else {
        setError("Something went wrong. Please try again.");
      }
      setBookingPending(false);
      return;
    }

    if (!data?.booking_id) {
      setError("Something went wrong. Please try again.");
      setBookingPending(false);
      return;
    }

    setConfirmData({
      bookingId: data.booking_id,
      cancelToken: data.cancel_token,
      serviceName: selectedService.name,
      staffName: selectedSlot.staff_name,
      startTime: selectedSlot.start_time,
    });

    setStep("confirm");
    setBookingPending(false);
  }, [selectedService, selectedSlot, contactName, contactEmail, contactPhone, business.id]);

  if (step === "confirm" && confirmData) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-[720px] px-6 py-8">
          <header className="mb-8 text-center">
            <h1 className="text-lg font-semibold text-text-primary">{business.name}</h1>
            {business.description && (
              <p className="mt-1 text-sm text-text-muted">{business.description}</p>
            )}
          </header>
          <BookingConfirmation
            businessName={business.name}
            customerName={contactName}
            customerEmail={contactEmail}
            serviceName={confirmData.serviceName}
            staffName={confirmData.staffName}
            startTime={confirmData.startTime}
            timezone={business.timezone}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[720px] px-6 py-8">
        <header className="mb-8 text-center">
          {business.logo_url && (
            <Image
              src={business.logo_url}
              alt={`${business.name} logo`}
              width={48}
              height={48}
              className="mx-auto mb-3 rounded-xl object-cover"
            />
          )}
          <h1 className="text-lg font-semibold text-text-primary">{business.name}</h1>
          {business.description && (
            <p className="mt-1 text-sm text-text-muted">{business.description}</p>
          )}
        </header>

        {/* Progress indicator */}
        <div className="mb-8 flex items-center justify-center gap-2">
          {["service", "staff", "date-slot", "contact"].map((s, i) => {
            const stepIndex = ["service", "staff", "date-slot", "contact"].indexOf(step);
            const isActive = i <= stepIndex;
            return (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-muted text-text-muted"
                  }`}
                >
                  {i + 1}
                </div>
                {i < 3 && (
                  <div
                    className={`h-px w-8 ${
                      i < stepIndex ? "bg-accent" : "bg-border"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {error && (
          <div className="mb-6 rounded-md bg-error-light px-3 py-2 text-sm text-error">
            {error}
          </div>
        )}

        {step === "service" && (
          <StepServiceSelect businessId={business.id} onSelect={handleServiceSelect} />
        )}

        {step === "staff" && selectedService && (
          <StepStaffSelect
            serviceId={selectedService.id}
            serviceName={selectedService.name}
            serviceDuration={selectedService.duration_minutes}
            servicePrice={selectedService.price}
            onSelect={handleStaffSelect}
            onBack={handleBackToServices}
          />
        )}

        {step === "date-slot" && selectedService && (
          <StepDateSlotPicker
            businessId={business.id}
            serviceId={selectedService.id}
            staffId={selectedStaff?.id ?? null}
            serviceDuration={selectedService.duration_minutes}
            businessTimezone={business.timezone}
            onSelect={handleSlotSelect}
            onBack={handleBackToStaff}
          />
        )}

        {step === "contact" && selectedService && selectedSlot && (
          <StepContactForm
            serviceName={selectedService.name}
            serviceDuration={selectedService.duration_minutes}
            servicePrice={selectedService.price}
            staffName={selectedSlot.staff_name}
            startTime={selectedSlot.start_time}
            businessTimezone={business.timezone}
            name={contactName}
            email={contactEmail}
            phone={contactPhone}
            onNameChange={setContactName}
            onEmailChange={setContactEmail}
            onPhoneChange={setContactPhone}
            onBack={handleBackToSlots}
            onSubmit={handleSubmitBooking}
            pending={bookingPending}
          />
        )}
      </div>
    </div>
  );
}
