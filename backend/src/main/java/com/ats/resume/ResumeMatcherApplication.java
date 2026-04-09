package com.ats.resume;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import com.ats.resume.entity.JobDescription;
import com.ats.resume.repository.JobDescriptionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import java.util.Arrays;

@SpringBootApplication
public class ResumeMatcherApplication {

	public static void main(String[] args) {
		SpringApplication.run(ResumeMatcherApplication.class, args);
	}

	@Bean
	public CommandLineRunner dataSeeder(JobDescriptionRepository repository) {
		return args -> {
			if (repository.count() == 0) {
				JobDescription jd1 = new JobDescription(null, "Java Full Stack Engineer", "Looking for a full stack dev.", Arrays.asList("Java", "Spring Boot", "MySQL", "React", "REST APIs", "Hibernate", "AWS"));
				JobDescription jd2 = new JobDescription(null, "Senior React Developer", "Frontend guru wanted.", Arrays.asList("React", "JavaScript", "TypeScript", "Node.js", "CSS", "Redux", "GraphQL"));
				repository.saveAll(Arrays.asList(jd1, jd2));
				System.out.println("Inserted Default Job Descriptions!");
			}
		};
	}
}
