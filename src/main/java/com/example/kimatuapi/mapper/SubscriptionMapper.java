package com.example.kimatuapi.mapper;

import com.example.kimatuapi.dto.Subscription;
import org.apache.ibatis.annotations.*;

import java.util.List;

@Mapper
public interface SubscriptionMapper {

    // すべての SQL で user_id を条件に入れ、他人のデータを操作できないようにする
    @Select("SELECT id, user_id, service_name, amount, billing_cycle, next_billing_date, category, memo, created_at, updated_at "
            + "FROM subscriptions WHERE user_id = #{userId} ORDER BY next_billing_date ASC, id ASC")
    List<Subscription> findAllByUserId(@Param("userId") long userId);

    @Select("SELECT id, user_id, service_name, amount, billing_cycle, next_billing_date, category, memo, created_at, updated_at "
            + "FROM subscriptions WHERE id = #{id} AND user_id = #{userId}")
    Subscription findByIdAndUserId(@Param("id") long id, @Param("userId") long userId);

    @Insert("INSERT INTO subscriptions (user_id, service_name, amount, billing_cycle, next_billing_date, category, memo) "
            + "VALUES (#{userId}, #{serviceName}, #{amount}, #{billingCycle}, #{nextBillingDate}, #{category}, #{memo})")
    @Options(useGeneratedKeys = true, keyProperty = "id", keyColumn = "id")
    int insert(Subscription subscription);

    @Update("UPDATE subscriptions SET service_name = #{serviceName}, amount = #{amount}, "
            + "billing_cycle = #{billingCycle}, next_billing_date = #{nextBillingDate}, "
            + "category = #{category}, memo = #{memo}, updated_at = CURRENT_TIMESTAMP "
            + "WHERE id = #{id} AND user_id = #{userId}")
    int update(Subscription subscription);

    @Delete("DELETE FROM subscriptions WHERE id = #{id} AND user_id = #{userId}")
    int delete(@Param("id") long id, @Param("userId") long userId);
}
