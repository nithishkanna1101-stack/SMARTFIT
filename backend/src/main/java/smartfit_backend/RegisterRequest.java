
package smartfit_backend;

public record RegisterRequest(
        String fullName,
        String email,
        String password
) {
}
