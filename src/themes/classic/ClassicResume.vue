<script setup lang="ts">
import type { ResumeContent } from '../../content/resume.schema'
import CompensationDisplay from '../../components/CompensationDisplay.vue'
import ContactChannels from '../../components/ContactChannels.vue'
import ResumeDateRange from '../../components/ResumeDateRange.vue'
import SkillTagList from '../../components/SkillTagList.vue'
import type { PublicSensitiveData } from '../../lib/sensitive'
import './classic.css'

defineProps<{
  resume: ResumeContent
  sensitive: PublicSensitiveData
}>()

const portraitUrl = '/images/profile.jpg'
</script>

<template>
  <div class="classic-resume">
    <div class="resume-page">
      <article
        class="resume-sheet"
        aria-labelledby="resume-name"
      >
        <header class="resume-hero">
          <img
            class="resume-portrait"
            :src="portraitUrl"
            width="400"
            height="400"
            :alt="`${resume.profile.name}的职业照`"
            decoding="async"
            fetchpriority="high"
          >

          <div class="resume-hero__copy">
            <p class="resume-eyebrow">
              个人简历 · Resume
            </p>
            <h1
              id="resume-name"
              class="resume-name"
            >
              <span class="resume-name__cn">{{ resume.profile.name }}</span>
              <span class="resume-name__en">{{ resume.profile.englishName }}</span>
            </h1>
            <p class="resume-headline">
              {{ resume.target.headline }}
            </p>
            <ul
              class="resume-focus"
              aria-label="职业方向"
            >
              <li
                v-for="item in resume.target.focus"
                :key="item"
              >
                {{ item }}
              </li>
            </ul>
            <ContactChannels
              class="resume-contacts"
              :contacts="sensitive.contacts"
            />
          </div>

          <div class="resume-side">
            <ul
              v-if="resume.socials.length > 0"
              class="resume-socials"
              aria-label="社交主页"
            >
              <li
                v-for="social in resume.socials"
                :key="social.id"
              >
                <a
                  :href="social.url"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{{ social.label }}</span>
                  <span
                    class="resume-socials__arrow"
                    aria-hidden="true"
                  >↗</span>
                </a>
              </li>
            </ul>
            <div class="resume-appearance">
              <slot name="appearance" />
            </div>
          </div>
        </header>

        <div class="resume-layout">
          <main class="resume-main">
            <section
              class="resume-section"
              aria-labelledby="summary-title"
            >
              <h2
                id="summary-title"
                class="resume-section-title"
              >
                职业概述
              </h2>
              <p class="resume-summary">
                {{ resume.target.summary }}
              </p>
            </section>

            <section
              class="resume-section"
              aria-labelledby="experience-title"
            >
              <h2
                id="experience-title"
                class="resume-section-title"
              >
                工作经历
              </h2>
              <ol class="resume-timeline">
                <li
                  v-for="experience in resume.experience"
                  :key="experience.id"
                  class="resume-timeline__item"
                  :class="{ 'resume-timeline__item--current': experience.current }"
                >
                  <span
                    class="resume-timeline__marker"
                    aria-hidden="true"
                  />
                  <div class="resume-timeline__head">
                    <div>
                      <h3 class="resume-role">
                        {{ experience.role }}
                      </h3>
                      <p class="resume-company">
                        <a
                          v-if="experience.companyUrl"
                          :href="experience.companyUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                        >{{ experience.company }}</a>
                        <span v-else>{{ experience.company }}</span>
                      </p>
                      <CompensationDisplay
                        class="resume-compensation"
                        :entry="sensitive.compensation[experience.id]"
                      />
                    </div>
                    <p class="resume-date">
                      <ResumeDateRange
                        class="resume-date-range"
                        :start="experience.start"
                        :end="experience.end"
                        :current="experience.current"
                      />
                    </p>
                  </div>
                  <ul class="resume-highlights">
                    <li
                      v-for="(highlight, index) in experience.highlights"
                      :key="`${experience.id}-highlight-${index}`"
                    >
                      {{ highlight }}
                    </li>
                  </ul>
                  <SkillTagList
                    v-if="experience.skills.length > 0"
                    class="resume-timeline__skills"
                    :items="experience.skills"
                    :label="`${experience.company}相关技能`"
                  />
                </li>
              </ol>
            </section>

            <section
              v-if="resume.education.length > 0"
              class="resume-section"
              aria-labelledby="education-title"
            >
              <h2
                id="education-title"
                class="resume-section-title"
              >
                教育背景
              </h2>
              <ol class="resume-education">
                <li
                  v-for="education in resume.education"
                  :key="education.id"
                  class="resume-education__item"
                >
                  <div class="resume-education__head">
                    <div>
                      <p class="resume-education__kind">
                        {{ education.kind === 'degree' ? '学历教育' : '在线课程' }}
                      </p>
                      <h3 class="resume-education__credential">
                        {{ education.credential }}
                      </h3>
                      <p class="resume-education__institution">
                        {{ education.institution }}
                      </p>
                    </div>
                    <p class="resume-education__years">
                      <time :datetime="String(education.startYear)">{{ education.startYear }}</time>
                      <span aria-hidden="true">—</span>
                      <time :datetime="String(education.endYear)">{{ education.endYear }}</time>
                    </p>
                  </div>
                  <p
                    v-if="education.details"
                    class="resume-education__details"
                  >
                    {{ education.details }}
                  </p>
                </li>
              </ol>
            </section>
          </main>

          <aside
            class="resume-aside"
            aria-label="技能与补充信息"
          >
            <section
              class="resume-section"
              aria-labelledby="skills-title"
            >
              <h2
                id="skills-title"
                class="resume-section-title"
              >
                专业能力
              </h2>
              <div
                v-for="group in resume.skills"
                :key="group.id"
                class="resume-skill-group"
              >
                <h3 class="resume-skill-group__title">
                  {{ group.label }}
                </h3>
                <SkillTagList
                  :items="group.items"
                  :label="group.label"
                  tone="quiet"
                />
              </div>
            </section>

            <section
              v-if="resume.languages.length > 0"
              class="resume-section"
              aria-labelledby="languages-title"
            >
              <h2
                id="languages-title"
                class="resume-section-title"
              >
                语言能力
              </h2>
              <ul class="resume-languages">
                <li
                  v-for="language in resume.languages"
                  :key="language.name"
                >
                  <span class="resume-language-name">{{ language.name }}</span>
                  <span class="resume-language-level">{{ language.level }}</span>
                </li>
              </ul>
            </section>

            <section
              v-if="resume.interests.length > 0"
              class="resume-section"
              aria-labelledby="interests-title"
            >
              <h2
                id="interests-title"
                class="resume-section-title"
              >
                兴趣与关注
              </h2>
              <SkillTagList
                :items="resume.interests"
                label="兴趣与关注"
                tone="quiet"
              />
            </section>
          </aside>
        </div>

        <footer class="resume-footer">
          <p>{{ resume.profile.name }} · {{ resume.profile.englishName }}</p>
          <a href="#top">回到顶部</a>
        </footer>
      </article>
    </div>
  </div>
</template>
