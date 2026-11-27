
package smartfit_backend;

import java.util.HashMap;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;

    public UserController(UserService userService,
                          UserRepository userRepository) {
        this.userService = userService;
        this.userRepository = userRepository;
    }

    @GetMapping("/{userId}")
    public Map<String, Object> getUser(@PathVariable Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                    new IllegalArgumentException("User not found"));

        Map<String, Object> response = new HashMap<>();
        response.put("userId", user.getId());
        response.put("fullName", user.getFullName());
        response.put("email", user.getEmail());
        response.put("weightKg", user.getWeightKg());

        return response;
    }

    @PostMapping("/{userId}/weight")
    public Map<String, Object> updateWeight(
            @PathVariable Long userId,
            @RequestBody Map<String, Double> request) {

        Double weightKg = request.get("weightKg");
        User user = userService.updateWeight(userId, weightKg);

        return Map.of(
                "message", "Weight updated successfully",
                "userId", user.getId(),
                "weightKg", user.getWeightKg()
        );
    }
}
