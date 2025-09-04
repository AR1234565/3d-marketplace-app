export interface TestUser {
  id: string
  name: string
  email: string
  role: "super_user" | "creator" | "user"
  avatar: string
  bio: string
  joinDate: string
  stats: {
    modelsCreated?: number
    modelsPurchased?: number
    totalSales?: number
    followers?: number
    following?: number
    reputation?: number
  }
}

export const testUsers: TestUser[] = [
  {
    id: "1",
    name: "Alex Chen",
    email: "alex.chen@example.com",
    role: "super_user",
    avatar: "/creator-avatar.png",
    bio: "Platform administrator and 3D modeling enthusiast. Ensuring quality and community standards.",
    joinDate: "2023-01-15",
    stats: {
      reputation: 9850,
      followers: 1250,
      following: 89,
    },
  },
  {
    id: "2",
    name: "Maya Rodriguez",
    email: "maya.rodriguez@example.com",
    role: "creator",
    avatar: "/creator-avatar-2.jpg",
    bio: "Professional 3D artist specializing in sci-fi vehicles and environments. 5+ years experience in game development.",
    joinDate: "2023-03-22",
    stats: {
      modelsCreated: 47,
      totalSales: 12450,
      followers: 892,
      following: 156,
      reputation: 8920,
    },
  },
  {
    id: "3",
    name: "David Kim",
    email: "david.kim@example.com",
    role: "user",
    avatar: "/user-avatar.jpg",
    bio: "Indie game developer and 3D enthusiast. Always looking for high-quality assets for my projects.",
    joinDate: "2023-06-10",
    stats: {
      modelsPurchased: 23,
      followers: 45,
      following: 234,
      reputation: 1250,
    },
  },
]

export const getCurrentUser = (): TestUser => {
  // For demo purposes, return Maya (creator) as default
  return testUsers[1]
}

export const getUserById = (id: string): TestUser | undefined => {
  return testUsers.find((user) => user.id === id)
}

export const getUsersByRole = (role: TestUser["role"]): TestUser[] => {
  return testUsers.filter((user) => user.role === role)
}
