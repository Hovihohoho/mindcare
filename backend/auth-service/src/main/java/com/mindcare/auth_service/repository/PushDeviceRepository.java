package com.mindcare.auth_service.repository;

import com.mindcare.auth_service.entity.PushDevice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PushDeviceRepository extends JpaRepository<PushDevice, UUID> {

    Optional<PushDevice> findByUserIdAndInstallationId(UUID userId, String installationId);

    Optional<PushDevice> findByPushToken(String pushToken);

    List<PushDevice> findByUserIdAndEnabledTrue(UUID userId);
}
