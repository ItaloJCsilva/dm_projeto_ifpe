package com.quizarena.quizarena_api.repository;

import com.quizarena.quizarena_api.entity.AchievementCode;
import com.quizarena.quizarena_api.entity.UserAchievement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UserAchievementRepository extends JpaRepository<UserAchievement, Long> {

    boolean existsByUserIdAndCode(Long userId, AchievementCode code);

    List<UserAchievement> findByUserIdOrderByEarnedAtDesc(Long userId);
}
