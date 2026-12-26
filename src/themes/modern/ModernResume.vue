<script setup lang="ts">
import type { ResumeContent } from '../../content/resume.schema'
import CompensationDisplay from '../../components/CompensationDisplay.vue'
import ContactChannels from '../../components/ContactChannels.vue'
import ResumeDateRange from '../../components/ResumeDateRange.vue'
import SkillTagList from '../../components/SkillTagList.vue'
import type { PublicSensitiveData } from '../../lib/sensitive'
import './modern.css'

defineProps<{
  resume: ResumeContent
  sensitive: PublicSensitiveData
}>()

const portraitUrl = '/images/profile.jpg'
</script>

<template>
  <div class="modern-resume">
    <article
      class="modern-board"
      aria-labelledby="resume-name"
    >
      <aside
        class="modern-rail"
        aria-label="个人简介与社交链接"
      >
        <img
          class="modern-portrait"
          :src="portraitUrl"
          width="400"
          height="400"
          :alt="`${resume.profile.name}的职业照`"
          decoding="async"
          fetchpriority="high"
        >
        <div class="modern-identity">
          <p class="modern-eyebrow">
            个人简历 · Resume
          </p>
          <h1
            id="resume-name"
            class="modern-name"
          >
            <span class="modern-name__cn">{{ resume.profile.name }}</span>
            <span class="modern-name__en">{{ resume.profile.englishName }}</span>
          </h1>
          <p class="modern-headline">
            {{ resume.target.headline }}
          </p>
          <ul
            class="modern-focus"
            aria-label="职业方向"
          >
            <li
              v-for="item in resume.target.focus"
              :key="item"
            >
              {{ item }}
            </li>
          </ul>
        </div>
        <ul
          v-if="resume.socials.length > 0"
          class="modern-socials"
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
              <span aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>
        <ContactChannels
          class="modern-contacts"
          :contacts="sensitive.contacts"
        />
        <div class="modern-appearance">
          <slot name="appearance" />
        </div>
      </aside>

      <main class="modern-main">
        <section
          class="modern-section"
          aria-labelledby="modern-summary-title"
        >
          <h2
            id="modern-summary-title"
            class="modern-section-title"
          >
            职业概述
          </h2>
          <p class="modern-summary">
            {{ resume.target.summary }}
          </p>
        </section>

        <section
          class="modern-section"
          aria-labelledby="modern-experience-title"
        >
          <h2
            id="modern-experience-title"
            class="modern-section-title"
          >
            <span
              class="modern-section-title__index"
              aria-hidden="true"
            >01</span>
            工作经历
          </h2>
          <ol class="modern-timeline">
            <li
              v-for="experience in resume.experience"
              :key="experience.id"
              class="modern-entry"
            >
              <div class="modern-entry__meta">
                <ResumeDateRange
                  class="modern-date-range"
                  :start="experience.start"
                  :end="experience.end"
                  :current="experience.current"
                />
              </div>
              <div class="modern-entry__body">
                <div class="modern-role-row">
                  <h3 class="modern-role">
                    {{ experience.role }}
                  </h3>
                  <span
                    v-if="experience.current"
                    class="modern-current"
                  >当前</span>
                </div>
                <p class="modern-company">
                  <a
                    v-if="experience.companyUrl"
                    :href="experience.companyUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                  >{{ experience.company }}</a>
                  <span v-else>{{ experience.company }}</span>
                </p>
                <CompensationDisplay
                  class="modern-compensation"
                  :entry="sensitive.compensation[experience.id]"
                />
                <ul class="modern-highlights">
                  <li
                    v-for="(highlight, index) in experience.highlights"
                    :key="`${experience.id}-highlight-${index}`"
                  >
                    {{ highlight }}
                  </li>
                </ul>
                <SkillTagList
                  v-if="experience.skills.length > 0"
                  class="modern-entry__skills"
                  :items="experience.skills"
                  :label="`${experience.company}相关技能`"
                />
              </div>
            </li>
          </ol>
        </section>

        <section
          v-if="resume.education.length > 0"
          class="modern-section"
          aria-labelledby="modern-education-title"
        >
          <h2
            id="modern-education-title"
            class="modern-section-title"
          >
            <span
              class="modern-section-title__index"
              aria-hidden="true"
            >02</span>
            教育背景
          </h2>
          <ol class="modern-education">
            <li
              v-for="education in resume.education"
              :key="education.id"
              class="modern-education__item"
            >
              <p class="modern-education__years">
                <time :datetime="String(education.startYear)">{{ education.startYear }}</time>
                <span aria-hidden="true">—</span>
                <time :datetime="String(education.endYear)">{{ education.endYear }}</time>
              </p>
              <div>
                <p class="modern-education__kind">
                  {{ education.kind === 'degree' ? '学历教育' : '在线课程' }}
                </p>
                <h3 class="modern-education__credential">
                  {{ education.credential }}
                </h3>
                <p class="modern-education__institution">
                  {{ education.institution }}
                </p>
                <p
                  v-if="education.details"
                  class="modern-education__details"
                >
                  {{ education.details }}
                </p>
              </div>
            </li>
          </ol>
        </section>

        <section
          class="modern-section"
          aria-labelledby="modern-skills-title"
        >
          <h2
            id="modern-skills-title"
            class="modern-section-title"
          >
            <span
              class="modern-section-title__index"
              aria-hidden="true"
            >03</span>
            专业能力
          </h2>
          <div class="modern-skills-grid">
            <div
              v-for="group in resume.skills"
              :key="group.id"
              class="modern-skill-group"
            >
              <h3 class="modern-skill-group__title">
                {{ group.label }}
              </h3>
              <SkillTagList
                :items="group.items"
                :label="group.label"
                tone="quiet"
              />
            </div>
          </div>
        </section>

        <section
          v-if="resume.languages.length > 0 || resume.interests.length > 0"
          class="modern-section"
          aria-labelledby="modern-other-title"
        >
          <h2
            id="modern-other-title"
            class="modern-section-title"
          >
            <span
              class="modern-section-title__index"
              aria-hidden="true"
            >04</span>
            其他信息
          </h2>
          <div class="modern-meta-grid">
            <div v-if="resume.languages.length > 0">
              <h3 class="modern-meta-title">
                语言能力
              </h3>
              <ul class="modern-languages">
                <li
                  v-for="language in resume.languages"
                  :key="language.name"
                >
                  <span class="modern-language-name">{{ language.name }}</span>
                  <span class="modern-language-level">{{ language.level }}</span>
                </li>
              </ul>
            </div>
            <div v-if="resume.interests.length > 0">
              <h3 class="modern-meta-title">
                兴趣与关注
              </h3>
              <SkillTagList
                :items="resume.interests"
                label="兴趣与关注"
                tone="quiet"
              />
            </div>
          </div>
        </section>

        <footer class="modern-footer">
          <p>{{ resume.profile.name }} · {{ resume.profile.englishName }}</p>
          <a href="#top">回到顶部</a>
        </footer>
      </main>
    </article>
  </div>
</template>
