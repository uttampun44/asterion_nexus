<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\SpecialistRequest;
use App\Models\Specialist;
use App\Models\Reservation;
use App\Models\Project;
use App\Models\AuditLog;
use App\Services\HrService;
use App\Services\ClientAuthorisationService;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReservationController extends Controller
{
    public function index(Request $request)
    {
        return Reservation::query()
            ->join('specialist_requests as requests', 'reservations.specialist_request_id', '=', 'requests.id')
            ->join('projects', 'requests.project_id', '=', 'projects.id')
            ->join('specialists', 'reservations.specialist_id', '=', 'specialists.id')
            ->where('projects.project_manager_id', $request->user()->id)
            ->orderByDesc('reservations.starts_at')
            ->get([
                'reservations.id',
                'reservations.specialist_request_id',
                'reservations.specialist_id',
                'reservations.starts_at',
                'reservations.ends_at',
                'reservations.status',
                'requests.expertise',
                'projects.name as project_name',
                'specialists.name as specialist_name',
            ]);
    }

    public function reviewQueue(Request $request)
    {
        return Reservation::query()
            ->join('specialist_requests as requests', 'reservations.specialist_request_id', '=', 'requests.id')
            ->join('projects', 'requests.project_id', '=', 'projects.id')
            ->join('specialists', 'reservations.specialist_id', '=', 'specialists.id')
            ->where('projects.project_manager_id', $request->user()->id)
            ->where('requests.status', 'OPEN')
            ->whereIn('reservations.status', ['CONFLICT', 'REFUSED'])
            ->orderByDesc('reservations.created_at')
            ->get([
                'reservations.id',
                'reservations.specialist_request_id',
                'reservations.specialist_id',
                'reservations.starts_at',
                'reservations.ends_at',
                'reservations.status',
                'reservations.reason',
                'requests.expertise',
                'projects.name as project_name',
                'specialists.name as specialist_name',
            ]);
    }

    public function reserve(Request $request, SpecialistRequest $specialistRequest,
        HrService $hr, ClientAuthorisationService $clients)
    {
        $data = $request->validate(['specialist_id' => ['required', 'exists:specialists,id']]);

        $this->checkManager($request, $specialistRequest->project_id);

        return DB::transaction(function () use ($request, $data, $specialistRequest, $hr, $clients) {
            $item = SpecialistRequest::lockForUpdate()->findOrFail($specialistRequest->id);
            $specialist = Specialist::lockForUpdate()->findOrFail($data['specialist_id']);

            abort_unless($item->status === 'OPEN', 422, 'Request is not open');
            $isRetry = Reservation::where('specialist_request_id', $item->id)->exists();
            $reason = $hr->getEmploymentStatus($specialist->staff_id) === 'ACTIVE'
                ? null
                : 'Employment not confirmed';

            if ($reason === null) {
                $certified = $specialist->certifications()
                    ->where('name', $item->expertise)
                    ->whereDate('valid_from', '<=', Carbon::parse($item->starts_at)->toDateString())
                    ->whereDate('valid_to', '>=', Carbon::parse($item->ends_at)->toDateString())
                    ->exists();
                if (! $certified) {
                    $reason = 'No valid certification for this period';
                }
            }

            if ($reason === null && $clients->isAuthorised($specialist->staff_id) !== 'APPROVED') {
                $reason = 'Client has not authorised this specialist';
            }

            if ($reason !== null) {
                $refusal = Reservation::create([
                    'specialist_request_id' => $item->id,
                    'specialist_id'         => $specialist->id,
                    'starts_at'             => $item->starts_at,
                    'ends_at'               => $item->ends_at,
                    'status'                => 'REFUSED',
                    'reason'                => $reason,
                ]);

                AuditLog::create([
                    'project_id' => $item->project_id,
                    'actor_id' => $request->user()->id,
                    'specialist_request_id' => $item->id,
                    'reservation_id' => $refusal->id,
                    'action' => $isRetry ? 'RESERVATION_RETRIED' : 'RESERVATION_REFUSED',
                    'details' => [
                        'result' => 'REFUSED',
                        'reason' => $reason,
                        'specialist_id' => $specialist->id,
                    ],
                ]);

                return response()->json([
                    'message' => $reason,
                    'reservation' => $refusal,
                ], 422);
            }

            $overlap = Reservation::where('specialist_id', $specialist->id)
                ->where('status', 'CONFIRMED')
                ->where('starts_at', '<', $item->ends_at)
                ->where('ends_at', '>', $item->starts_at)
                ->exists();

            $reservation = Reservation::create([
                'specialist_request_id' => $item->id,
                'specialist_id'         => $specialist->id,
                'starts_at'             => $item->starts_at,
                'ends_at'               => $item->ends_at,
                'status'                => $overlap ? 'CONFLICT' : 'CONFIRMED',
                'reason'                => $overlap ? 'Specialist is already booked for this period' : null,
            ]);

            if (! $overlap) {
                $item->update(['status' => 'CONFIRMED']);
            }

            AuditLog::create([
                'project_id' => $item->project_id,
                'actor_id' => $request->user()->id,
                'specialist_request_id' => $item->id,
                'reservation_id' => $reservation->id,
                'action' => $isRetry
                    ? 'RESERVATION_RETRIED'
                    : ($overlap ? 'RESERVATION_CONFLICT' : 'RESERVATION_CONFIRMED'),
                'details' => [
                    'result' => $reservation->status,
                    'reason' => $reservation->reason,
                    'specialist_id' => $specialist->id,
                ],
            ]);

            return response()->json($reservation, $overlap ? 409 : 201);
        });
    }

    public function cancel(Request $request, Reservation $reservation)
    {
        return DB::transaction(function () use ($request, $reservation) {
            $booking = Reservation::lockForUpdate()->findOrFail($reservation->id);
            $item = SpecialistRequest::lockForUpdate()->findOrFail($booking->specialist_request_id);

            $this->checkManager($request, $item->project_id);

            abort_unless($booking->status === 'CONFIRMED', 422, 'Only confirmed reservations can be cancelled');
            abort_unless(Carbon::parse($booking->starts_at)->isFuture(), 422, 'Only future reservations can be cancelled');

            $booking->update(['status' => 'CANCELLED']);

            $hasConfirmedReservation = Reservation::where('specialist_request_id', $item->id)
                ->where('status', 'CONFIRMED')
                ->exists();
            if (! $hasConfirmedReservation) {
                $item->update(['status' => 'OPEN']);
            }

            AuditLog::create([
                'project_id' => $item->project_id,
                'actor_id' => $request->user()->id,
                'specialist_request_id' => $item->id,
                'reservation_id' => $booking->id,
                'action' => 'RESERVATION_CANCELLED',
                'details' => [
                    'previous_status' => 'CONFIRMED',
                    'status' => 'CANCELLED',
                    'specialist_id' => $booking->specialist_id,
                    'starts_at' => $booking->starts_at,
                    'ends_at' => $booking->ends_at,
                ],
            ]);

            return response()->json($booking->fresh());
        });
    }

    private function checkManager(Request $request, int|string $projectId): void
    {
        $project = Project::findOrFail($projectId);
        $user = $request->user();

        abort_unless($user->hasRole('project-manager')
            && $project->project_manager_id === $user->id, 403);
    }
}
