import { useTranslation } from 'react-i18next'
import ProjectCard from './ProjectCard'
import type { ProjectData } from '../types'

const ProjectsSection = ({
  isDarkMode,
}: { isDarkMode?: boolean } = {}): JSX.Element => {
  const { t } = useTranslation()

  const projectsData: ProjectData[] = [
    {
      id: 1,
      title: 'Volute',
      description: t('projects.volute.description'),
      gitUrl: '',
      previewUrl: '/volute',
      note: 'iPhone, iPad, Apple Watch',
      image: '/volute/img/spiral.webp',
    },
    {
      id: 2,
      title: 'Plantim',
      description: t('projects.plantiq.description'),
      gitUrl: '',
      previewUrl: 'https://plantim.app/',
    },
    {
      id: 3,
      title: 'Hotel Middle Earth',
      description: t('projects.hotelmiddleearth.description'),
      gitUrl: 'https://github.com/utkucikmaz/Hotel-Middle-Earth',
      previewUrl: 'https://utkucikmaz.github.io/Hotel-Middle-Earth/',
    },
  ]

  return (
    <section id='projects' className='lg:mb-20'>
      <div className='text-center mb-16'>
        <h2 className='text-4xl lg:text-5xl font-bold text-neutral-900 dark:text-neutral-50 mb-4'>
          {t('projects.title')}
        </h2>
        <p className='text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto text-lg'>
          {t('projects.subtitle')}
        </p>
      </div>

      <div className='grid md:grid-cols-2 lg:grid-cols-2 gap-8 max-w-5xl mx-auto'>
        {projectsData.map((project) => (
          <ProjectCard
            key={project.id}
            title={project.title}
            description={project.description}
            gitUrl={project.gitUrl}
            previewUrl={project.previewUrl}
            note={project.note}
            image={project.image}
            isDarkMode={isDarkMode}
          />
        ))}
      </div>
    </section>
  )
}

export default ProjectsSection
