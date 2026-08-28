import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon, Clock, Video, MapPin, CheckCircle } from "lucide-react";
import { format, addDays, startOfDay, setHours, setMinutes } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import LoadingSpinner from "@/components/LoadingSpinner";

interface AppointmentSchedulerProps {
  clientId: Id<"clients">;
}

export default function AppointmentScheduler({ clientId }: AppointmentSchedulerProps) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [location, setLocation] = useState<"video" | "inperson">("video");
  const [notes, setNotes] = useState("");
  const [isBooked, setIsBooked] = useState(false);

  const appointmentTypes = useQuery(api.portalEnhanced.getAppointmentTypes);
  const bookAppointment = useMutation(api.portalEnhanced.bookAppointment);

  const portalData = useQuery(api.portalEnhanced.getEnhancedPortalData, { clientId });
  const matters = portalData?.matters || [];
  const [selectedMatter, setSelectedMatter] = useState<Id<"matters"> | undefined>(undefined);

  // Generate available time slots for selected date
  const getAvailableTimeSlots = () => {
    if (!selectedDate) return [];
    
    const slots = [];
    const startHour = 9;
    const endHour = 17;
    
    for (let hour = startHour; hour < endHour; hour++) {
      slots.push(`${hour.toString().padStart(2, "0")}:00`);
      slots.push(`${hour.toString().padStart(2, "0")}:30`);
    }
    
    return slots;
  };

  const availableTimeSlots = getAvailableTimeSlots();

  const handleBookAppointment = async () => {
    if (!selectedType || !selectedDate || !selectedTime) {
      toast({
        title: "Missing information",
        description: "Please complete all required fields.",
        variant: "destructive",
      });
      return;
    }

    try {
      const [hours, minutes] = selectedTime.split(":").map(Number);
      const appointmentDate = setMinutes(setHours(selectedDate, hours), minutes);

      await bookAppointment({
        clientId,
        matterId: selectedMatter,
        appointmentTypeId: selectedType._id,
        start: appointmentDate.getTime(),
        notes,
        location: location === "video" ? "Video Call" : "In Person",
      });

      setIsBooked(true);
      toast({
        title: "Appointment booked!",
        description: "You will receive a confirmation email shortly.",
      });
    } catch (error: any) {
      toast({
        title: "Booking failed",
        description: error.message || "Failed to book appointment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedType(null);
    setSelectedDate(undefined);
    setSelectedTime("");
    setLocation("video");
    setNotes("");
    setIsBooked(false);
  };

  if (!appointmentTypes) {
    return <LoadingSpinner />;
  }

  if (isBooked) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardContent className="pt-12 pb-12 text-center">
          <div className="mb-6">
            <div className="h-16 w-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <h2 className="legal-page-title text-xl mb-2">Appointment confirmed</h2>
          <p className="text-muted-foreground mb-6">
            Your appointment has been successfully scheduled.
          </p>
          <div className="bg-muted rounded-lg p-2 mb-6 text-left max-w-md mx-auto">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{selectedType?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedDate && format(selectedDate, "EEEE, MMMM d, yyyy")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm">{selectedTime} ({selectedType?.duration} minutes)</p>
              </div>
              <div className="flex items-center gap-2">
                {location === "video" ? (
                  <Video className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                )}
                <p className="text-sm">{location === "video" ? "Video Call" : "In Person"}</p>
              </div>
            </div>
          </div>
          <div className="flex justify-center gap-2">
            <Button onClick={handleReset}>Schedule Another</Button>
            <Button variant="outline" onClick={() => window.history.back()}>
              Back to Portal
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="legal-page space-y-2">
      <header>
        <h2 className="legal-page-title text-xl">Schedule appointment</h2>
        <p className="legal-page-desc">Book a meeting with your attorney</p>
      </header>

      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-2">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center">
            <div
              className={`h-8 w-8 rounded-full flex items-center justify-center ${
                s === step
                  ? "bg-primary text-primary-foreground"
                  : s < step
                  ? "bg-green-600 text-white"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {s < step ? <CheckCircle className="h-5 w-5" /> : s}
            </div>
            {s < 3 && <div className="w-12 h-0.5 bg-muted" />}
          </div>
        ))}
      </div>

      {/* Step 1: Select Appointment Type */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Select Appointment Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {appointmentTypes.map((type) => (
                <div
                  key={type._id}
                  className={`border-2 rounded-lg p-2 cursor-pointer transition-all ${
                    selectedType?._id === type._id
                      ? "border-primary bg-primary/5"
                      : "border-muted hover:border-primary/50"
                  }`}
                  onClick={() => setSelectedType(type)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold">{type.name}</h4>
                    <Badge>{type.duration} min</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{type.description}</p>
                  {type.price && (
                    <p className="text-sm font-medium mt-2">${type.price}</p>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-end mt-6">
              <Button onClick={() => setStep(2)} disabled={!selectedType}>
                Next
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Choose Date & Time */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Choose Date & Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                <Label className="mb-2 block">Select Date</Label>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(date) => date < startOfDay(new Date())}
                  className="rounded-md border"
                />
              </div>
              <div>
                <Label className="mb-2 block">Available Times for {selectedDate ? format(selectedDate, "MMM d") : "..."}</Label>
                {selectedDate ? (
                  <div className="grid grid-cols-2 gap-2 max-h-[350px] overflow-y-auto">
                    {availableTimeSlots.map((time) => (
                      <Button
                        key={time}
                        variant={selectedTime === time ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedTime(time)}
                      >
                        {time}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">
                    Please select a date first
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-between mt-6">
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={() => setStep(3)} disabled={!selectedDate || !selectedTime}>
                Next
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Meeting Details */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 3: Meeting Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <Label className="mb-2 block">Related Case (Optional)</Label>
                <select
                  className="w-full border rounded-md p-2"
                  value={selectedMatter || ""}
                  onChange={(e) => setSelectedMatter(e.target.value as Id<"matters">)}
                >
                  <option value="">No specific case</option>
                  {matters.map((matter) => (
                    <option key={matter._id} value={matter._id}>
                      {matter.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="mb-2 block">Location</Label>
                <RadioGroup value={location} onValueChange={(v: any) => setLocation(v)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="video" id="video" />
                    <Label htmlFor="video" className="flex items-center gap-2 cursor-pointer">
                      <Video className="h-4 w-4" />
                      Video Call
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="inperson" id="inperson" />
                    <Label htmlFor="inperson" className="flex items-center gap-2 cursor-pointer">
                      <MapPin className="h-4 w-4" />
                      In Person
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div>
                <Label className="mb-2 block">Notes (Optional)</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="What would you like to discuss?"
                  rows={4}
                />
              </div>

              {/* Summary */}
              <div className="bg-muted rounded-lg p-2">
                <h4 className="font-semibold mb-3">Appointment Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Type:</span>
                    <span className="font-medium">{selectedType?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date:</span>
                    <span className="font-medium">
                      {selectedDate && format(selectedDate, "MMM d, yyyy")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time:</span>
                    <span className="font-medium">{selectedTime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Duration:</span>
                    <span className="font-medium">{selectedType?.duration} minutes</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Location:</span>
                    <span className="font-medium capitalize">{location === "video" ? "Video Call" : "In Person"}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <Button variant="outline" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button onClick={handleBookAppointment}>
                Schedule Appointment
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
