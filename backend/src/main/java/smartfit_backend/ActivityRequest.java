

package smartfit_backend;

public record ActivityRequest(
    Long userId,
    String sportType,
    Double distanceMeters,
    Integer durationSeconds
) {
}
